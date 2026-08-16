package service

import (
	"context"
	"encoding/json"

	"github.com/google/uuid"
	"flowcollab/backend/internal/models"
	"flowcollab/backend/internal/repository"
)

type DiagramService struct {
	diagramRepo *repository.DiagramRepository
	versionRepo *repository.VersionRepository
}

func NewDiagramService(diagramRepo *repository.DiagramRepository, versionRepo *repository.VersionRepository) *DiagramService {
	return &DiagramService{
		diagramRepo: diagramRepo,
		versionRepo: versionRepo,
	}
}

type CreateDiagramRequest struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Data        json.RawMessage `json:"data"`
}

func (s *DiagramService) Create(ctx context.Context, userID uuid.UUID, req *CreateDiagramRequest) (*models.Diagram, error) {
	diagram := &models.Diagram{
		Name:        req.Name,
		Description: req.Description,
		Data:        req.Data,
		CreatedBy:   userID,
	}

	if err := s.diagramRepo.Create(ctx, diagram); err != nil {
		return nil, err
	}

	versionNumber, err := s.versionRepo.GetNextVersionNumber(ctx, diagram.ID)
	if err != nil {
		return nil, err
	}

	version := &models.DiagramVersion{
		DiagramID:     diagram.ID,
		VersionNumber: versionNumber,
		Data:          req.Data,
		SnapshotType:  "full",
		CreatedBy:     userID,
		ChangeSummary: "Initial diagram created",
	}

	if err := s.versionRepo.Create(ctx, version); err != nil {
		return nil, err
	}

	return diagram, nil
}

func (s *DiagramService) Get(ctx context.Context, id uuid.UUID) (*models.Diagram, error) {
	return s.diagramRepo.GetByID(ctx, id)
}

func (s *DiagramService) List(ctx context.Context, userID uuid.UUID) ([]*models.Diagram, error) {
	return s.diagramRepo.List(ctx, userID)
}

func (s *DiagramService) Update(ctx context.Context, diagram *models.Diagram) error {
	return s.diagramRepo.Update(ctx, diagram)
}

func (s *DiagramService) Delete(ctx context.Context, id uuid.UUID) error {
	return s.diagramRepo.Delete(ctx, id)
}

func (s *DiagramService) ListVersions(ctx context.Context, diagramID uuid.UUID) ([]*models.DiagramVersion, error) {
	return s.versionRepo.List(ctx, diagramID)
}

func (s *DiagramService) Rollback(ctx context.Context, diagramID uuid.UUID, versionNumber int, userID uuid.UUID) error {
	version, err := s.versionRepo.GetByVersionNumber(ctx, diagramID, versionNumber)
	if err != nil {
		return err
	}

	nextVersionNumber, err := s.versionRepo.GetNextVersionNumber(ctx, diagramID)
	if err != nil {
		return err
	}

	newVersion := &models.DiagramVersion{
		DiagramID:     diagramID,
		VersionNumber: nextVersionNumber,
		Data:          version.Data,
		SnapshotType:  "full",
		CreatedBy:     userID,
		ChangeSummary: "Rollback to version " + string(rune(versionNumber)),
	}

	return s.versionRepo.Create(ctx, newVersion)
}
