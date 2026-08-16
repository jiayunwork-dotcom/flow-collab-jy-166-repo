package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"flowcollab/backend/internal/database"
	"flowcollab/backend/internal/models"
)

type VersionRepository struct {
	db *database.PostgresDB
}

func NewVersionRepository(db *database.PostgresDB) *VersionRepository {
	return &VersionRepository{db: db}
}

func (r *VersionRepository) Create(ctx context.Context, version *models.DiagramVersion) error {
	query := `
		INSERT INTO diagram_versions (id, diagram_id, version_number, data, snapshot_type, created_by, created_at, change_summary)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`
	version.ID = uuid.New()
	version.CreatedAt = time.Now()

	_, err := r.db.Pool.Exec(ctx, query,
		version.ID, version.DiagramID, version.VersionNumber, version.Data, version.SnapshotType, version.CreatedBy, version.CreatedAt, version.ChangeSummary)
	return err
}

func (r *VersionRepository) GetLatest(ctx context.Context, diagramID uuid.UUID) (*models.DiagramVersion, error) {
	query := `
		SELECT id, diagram_id, version_number, data, snapshot_type, created_by, created_at, change_summary
		FROM diagram_versions
		WHERE diagram_id = $1
		ORDER BY version_number DESC
		LIMIT 1
	`
	version := &models.DiagramVersion{}
	err := r.db.Pool.QueryRow(ctx, query, diagramID).Scan(
		&version.ID, &version.DiagramID, &version.VersionNumber, &version.Data, &version.SnapshotType, &version.CreatedBy, &version.CreatedAt, &version.ChangeSummary)
	if err != nil {
		return nil, err
	}
	return version, nil
}

func (r *VersionRepository) List(ctx context.Context, diagramID uuid.UUID) ([]*models.DiagramVersion, error) {
	query := `
		SELECT id, diagram_id, version_number, data, snapshot_type, created_by, created_at, change_summary
		FROM diagram_versions
		WHERE diagram_id = $1
		ORDER BY version_number DESC
	`
	rows, err := r.db.Pool.Query(ctx, query, diagramID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var versions []*models.DiagramVersion
	for rows.Next() {
		version := &models.DiagramVersion{}
		err := rows.Scan(&version.ID, &version.DiagramID, &version.VersionNumber, &version.Data, &version.SnapshotType, &version.CreatedBy, &version.CreatedAt, &version.ChangeSummary)
		if err != nil {
			return nil, err
		}
		versions = append(versions, version)
	}
	return versions, nil
}

func (r *VersionRepository) GetByVersionNumber(ctx context.Context, diagramID uuid.UUID, versionNumber int) (*models.DiagramVersion, error) {
	query := `
		SELECT id, diagram_id, version_number, data, snapshot_type, created_by, created_at, change_summary
		FROM diagram_versions
		WHERE diagram_id = $1 AND version_number = $2
	`
	version := &models.DiagramVersion{}
	err := r.db.Pool.QueryRow(ctx, query, diagramID, versionNumber).Scan(
		&version.ID, &version.DiagramID, &version.VersionNumber, &version.Data, &version.SnapshotType, &version.CreatedBy, &version.CreatedAt, &version.ChangeSummary)
	if err != nil {
		return nil, err
	}
	return version, nil
}

func (r *VersionRepository) GetNextVersionNumber(ctx context.Context, diagramID uuid.UUID) (int, error) {
	query := `
		SELECT COALESCE(MAX(version_number), 0) + 1
		FROM diagram_versions
		WHERE diagram_id = $1
	`
	var nextVersion int
	err := r.db.Pool.QueryRow(ctx, query, diagramID).Scan(&nextVersion)
	if err != nil {
		return 0, err
	}
	return nextVersion, nil
}
