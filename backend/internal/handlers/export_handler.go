package handlers

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"flowcollab/backend/internal/service"
)

type ExportHandler struct {
	exportService *service.ExportService
}

func NewExportHandler(exportService *service.ExportService) *ExportHandler {
	return &ExportHandler{exportService: exportService}
}

func (h *ExportHandler) ExportJSON(c echo.Context) error {
	id := c.Param("id")
	_ = id

	data := []byte(`{"nodes": [], "edges": [], "lanes": []}`)
	result, err := h.exportService.ExportJSON(data)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	c.Response().Header().Set("Content-Type", "application/json")
	c.Response().Header().Set("Content-Disposition", "attachment; filename=diagram.json")
	return c.Blob(http.StatusOK, "application/json", result)
}

func (h *ExportHandler) ExportBPMN(c echo.Context) error {
	id := c.Param("id")
	_ = id

	data := []byte(`{"nodes": [], "edges": [], "lanes": []}`)
	result, err := h.exportService.ExportBPMN(data)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	c.Response().Header().Set("Content-Type", "application/xml")
	c.Response().Header().Set("Content-Disposition", "attachment; filename=diagram.bpmn")
	return c.Blob(http.StatusOK, "application/xml", result)
}

func (h *ExportHandler) ExportSVG(c echo.Context) error {
	id := c.Param("id")
	_ = id

	svg := []byte(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"></svg>`)

	c.Response().Header().Set("Content-Type", "image/svg+xml")
	c.Response().Header().Set("Content-Disposition", "attachment; filename=diagram.svg")
	return c.Blob(http.StatusOK, "image/svg+xml", svg)
}

func (h *ExportHandler) ExportPNG(c echo.Context) error {
	id := c.Param("id")
	_ = id

	return c.JSON(http.StatusOK, map[string]string{"message": "PNG export handled by frontend"})
}

func (h *ExportHandler) ImportJSON(c echo.Context) error {
	file, err := c.FormFile("file")
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "no file uploaded"})
	}

	src, err := file.Open()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}
	defer src.Close()

	data := make([]byte, file.Size)
	src.Read(data)

	result, err := h.exportService.ImportJSON(data)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, result)
}

func (h *ExportHandler) ImportBPMN(c echo.Context) error {
	file, err := c.FormFile("file")
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "no file uploaded"})
	}

	src, err := file.Open()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}
	defer src.Close()

	data := make([]byte, file.Size)
	src.Read(data)

	result, err := h.exportService.ImportBPMN(data)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusOK, result)
}
