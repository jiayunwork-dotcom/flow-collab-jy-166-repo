package handlers

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"flowcollab/backend/internal/service"
)

type ValidationHandler struct {
	validationService *service.ValidationService
}

func NewValidationHandler(validationService *service.ValidationService) *ValidationHandler {
	return &ValidationHandler{validationService: validationService}
}

func (h *ValidationHandler) Validate(c echo.Context) error {
	id := c.Param("id")
	_ = id

	var req struct {
		Data []byte `json:"data"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	errors, err := h.validationService.Validate(req.Data)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"valid":  len(errors) == 0,
		"errors": errors,
	})
}
