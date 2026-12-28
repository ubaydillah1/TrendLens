package dto

type UserResponse struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

type UserRegisterRequest struct {
	Name     string `json:"name" binding:"required,min=2"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

type UserLoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthResponse struct {
	Token *string      `json:"token"`
	User  UserResponse `json:"user"`
}

type UpdateCreatorSettingsRequest struct {
	Niche           string `json:"niche" binding:"required"`
	UserPositioning string `json:"user_positioning" binding:"required"`
	Language        string `json:"language" binding:"omitempty,oneof=id en"`
	ScheduleHour    int    `json:"schedule_hour" binding:"gte=0,lte=23"`
}
