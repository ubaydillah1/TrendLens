package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"trendlens-core/internal/model"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

func init() {
	gin.SetMode(gin.TestMode)
}

func makeTestToken(t *testing.T, secret string, method jwt.SigningMethod, claims jwt.MapClaims) string {
	t.Helper()
	token := jwt.NewWithClaims(method, claims)
	signed, err := token.SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("failed to sign test token: %v", err)
	}
	return signed
}

func TestAuthMiddleware(t *testing.T) {
	const secret = "test-secret"
	validUserID := uuid.New()

	tests := []struct {
		name       string
		cookieVal  string
		setCookie  bool
		wantStatus int
	}{
		{
			name:       "missing cookie",
			setCookie:  false,
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:       "empty cookie",
			setCookie:  true,
			cookieVal:  "",
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:       "malformed token",
			setCookie:  true,
			cookieVal:  "not-a-jwt",
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:      "wrong secret",
			setCookie: true,
			cookieVal: makeTestToken(t, "wrong-secret", jwt.SigningMethodHS256, jwt.MapClaims{
				"sub":  validUserID.String(),
				"role": string(model.RoleUser),
				"exp":  time.Now().Add(time.Hour).Unix(),
			}),
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:      "expired token",
			setCookie: true,
			cookieVal: makeTestToken(t, secret, jwt.SigningMethodHS256, jwt.MapClaims{
				"sub":  validUserID.String(),
				"role": string(model.RoleUser),
				"exp":  time.Now().Add(-time.Hour).Unix(),
			}),
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:      "missing sub claim",
			setCookie: true,
			cookieVal: makeTestToken(t, secret, jwt.SigningMethodHS256, jwt.MapClaims{
				"role": string(model.RoleUser),
				"exp":  time.Now().Add(time.Hour).Unix(),
			}),
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:      "invalid uuid in sub claim",
			setCookie: true,
			cookieVal: makeTestToken(t, secret, jwt.SigningMethodHS256, jwt.MapClaims{
				"sub":  "not-a-uuid",
				"role": string(model.RoleUser),
				"exp":  time.Now().Add(time.Hour).Unix(),
			}),
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:      "valid token",
			setCookie: true,
			cookieVal: makeTestToken(t, secret, jwt.SigningMethodHS256, jwt.MapClaims{
				"sub":  validUserID.String(),
				"role": string(model.RoleAdmin),
				"exp":  time.Now().Add(time.Hour).Unix(),
			}),
			wantStatus: http.StatusOK,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			r := gin.New()
			r.GET("/protected", AuthMiddleware(secret), func(c *gin.Context) {
				uid, ok := GetUserID(c)
				if !ok || uid != validUserID {
					c.Status(http.StatusInternalServerError)
					return
				}
				role, _ := c.Get(ContextRoleKey)
				if role != string(model.RoleAdmin) {
					c.Status(http.StatusInternalServerError)
					return
				}
				c.Status(http.StatusOK)
			})

			req := httptest.NewRequest(http.MethodGet, "/protected", nil)
			if tc.setCookie {
				req.AddCookie(&http.Cookie{Name: AuthCookieName, Value: tc.cookieVal})
			}

			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			if w.Code != tc.wantStatus {
				t.Fatalf("got status %d, want %d (body: %s)", w.Code, tc.wantStatus, w.Body.String())
			}
		})
	}
}

func TestAuthMiddleware_WrongSigningMethod(t *testing.T) {
	// Token signed with alg=none should be rejected by signing method check
	token := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.MapClaims{
		"sub": uuid.New().String(),
		"exp": time.Now().Add(time.Hour).Unix(),
	})
	signed, err := token.SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatalf("failed to sign none token: %v", err)
	}

	r := gin.New()
	r.GET("/protected", AuthMiddleware("secret"), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.AddCookie(&http.Cookie{Name: AuthCookieName, Value: signed})
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("got status %d, want 401", w.Code)
	}
}

func TestRequireRole(t *testing.T) {
	tests := []struct {
		name       string
		setRole    bool
		roleVal    any
		allowed    []model.UserRole
		wantStatus int
	}{
		{
			name:       "missing role in context",
			setRole:    false,
			allowed:    []model.UserRole{model.RoleAdmin},
			wantStatus: http.StatusUnauthorized,
		},
		{
			name:       "non-string role in context",
			setRole:    true,
			roleVal:    123,
			allowed:    []model.UserRole{model.RoleAdmin},
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "role not allowed",
			setRole:    true,
			roleVal:    string(model.RoleUser),
			allowed:    []model.UserRole{model.RoleAdmin},
			wantStatus: http.StatusForbidden,
		},
		{
			name:       "role allowed",
			setRole:    true,
			roleVal:    string(model.RoleAdmin),
			allowed:    []model.UserRole{model.RoleAdmin, model.RoleUser},
			wantStatus: http.StatusOK,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			r := gin.New()
			r.GET("/admin", func(c *gin.Context) {
				if tc.setRole {
					c.Set(ContextRoleKey, tc.roleVal)
				}
				c.Next()
			}, RequireRole(tc.allowed...), func(c *gin.Context) {
				c.Status(http.StatusOK)
			})

			req := httptest.NewRequest(http.MethodGet, "/admin", nil)
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			if w.Code != tc.wantStatus {
				t.Fatalf("got status %d, want %d", w.Code, tc.wantStatus)
			}
		})
	}
}

func TestGetUserID(t *testing.T) {
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)

	if id, ok := GetUserID(c); ok || id != uuid.Nil {
		t.Fatalf("expected (Nil, false), got (%v, %v)", id, ok)
	}

	c.Set(ContextUserIDKey, "wrong-type")
	if id, ok := GetUserID(c); ok || id != uuid.Nil {
		t.Fatalf("expected (Nil, false) for wrong type, got (%v, %v)", id, ok)
	}

	expected := uuid.New()
	c.Set(ContextUserIDKey, expected)
	if id, ok := GetUserID(c); !ok || id != expected {
		t.Fatalf("expected (%v, true), got (%v, %v)", expected, id, ok)
	}
}
