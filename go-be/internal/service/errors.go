package service

import "errors"

var (
	ErrForbidden               = errors.New("forbidden: you do not have access to this report")
	ErrUserAlreadyExists       = errors.New("user already exists")
	ErrInvalidCredentials      = errors.New("invalid email or password")
	ErrUserNotFound            = errors.New("user not found")
	ErrCreatorSettingsNotFound = errors.New("creator settings not found")
)
