package handlers

import (
	"net/http"
	"strconv"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"flowcollab/backend/internal/service"
)

type DiagramHandler struct {
	diagramService *service.DiagramService
}

func NewDiagramHandler(diagramService *service.DiagramService) *DiagramHandler {
	return &DiagramHandler{diagramService: diagramService}
}

func (h *DiagramHandler) Create(c echo.Context) error {
	userID := c.Get("user_id").(uuid.UUID)

	var req service.CreateDiagramRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	diagram, err := h.diagramService.Create(c.Request().Context(), userID, &req)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusCreated, diagram)
}

func (h *DiagramHandler) Get(c echo.Context) error {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid diagram id"})
	}

	diagram, err := h.diagramService.Get(c.Request().Context(), id)
	if err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "diagram not found"})
	}

	return c.JSON(http.StatusOK, diagram)
}

func (h *DiagramHandler) List(c echo.Context) error {
	userID := c.Get("user_id").(uuid.UUID)

	diagrams, err := h.diagramService.List(c.Request().Context(), userID)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, diagrams)
}

func (h *DiagramHandler) Update(c echo.Context) error {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid diagram id"})
	}

	diagram, err := h.diagramService.Get(c.Request().Context(), id)
	if err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "diagram not found"})
	}

	if err := c.Bind(diagram); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	if err := h.diagramService.Update(c.Request().Context(), diagram); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, diagram)
}

func (h *DiagramHandler) Delete(c echo.Context) error {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid diagram id"})
	}

	if err := h.diagramService.Delete(c.Request().Context(), id); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.NoContent(http.StatusNoContent)
}

func (h *DiagramHandler) Versions(c echo.Context) error {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid diagram id"})
	}

	versions, err := h.diagramService.ListVersions(c.Request().Context(), id)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, versions)
}

func (h *DiagramHandler) Rollback(c echo.Context) error {
	userID := c.Get("user_id").(uuid.UUID)
	diagramID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid diagram id"})
	}

	versionNumber, err := strconv.Atoi(c.Param("version"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid version number"})
	}

	if err := h.diagramService.Rollback(c.Request().Context(), diagramID, versionNumber, userID); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.NoContent(http.StatusOK)
}
