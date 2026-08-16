package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"flowcollab/backend/internal/database"
	"flowcollab/backend/internal/models"
)

type DiagramRepository struct {
	db *database.PostgresDB
}

func NewDiagramRepository(db *database.PostgresDB) *DiagramRepository {
	return &DiagramRepository{db: db}
}

func (r *DiagramRepository) Create(ctx context.Context, diagram *models.Diagram) error {
	query := `
		INSERT INTO diagrams (id, name, description, created_by, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6)
	`
	diagram.ID = uuid.New()
	diagram.CreatedAt = time.Now()
	diagram.UpdatedAt = time.Now()

	_, err := r.db.Pool.Exec(ctx, query,
		diagram.ID, diagram.Name, diagram.Description, diagram.CreatedBy, diagram.CreatedAt, diagram.UpdatedAt)
	return err
}

func (r *DiagramRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Diagram, error) {
	query := `
		SELECT id, name, description, created_by, created_at, updated_at
		FROM diagrams WHERE id = $1
	`
	diagram := &models.Diagram{}
	err := r.db.Pool.QueryRow(ctx, query, id).Scan(
		&diagram.ID, &diagram.Name, &diagram.Description, &diagram.CreatedBy, &diagram.CreatedAt, &diagram.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return diagram, nil
}

func (r *DiagramRepository) List(ctx context.Context, userID uuid.UUID) ([]*models.Diagram, error) {
	query := `
		SELECT d.id, d.name, d.description, d.created_by, d.created_at, d.updated_at
		FROM diagrams d
		LEFT JOIN collaborators c ON d.id = c.diagram_id
		WHERE d.created_by = $1 OR c.user_id = $1
	`
	rows, err := r.db.Pool.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var diagrams []*models.Diagram
	for rows.Next() {
		diagram := &models.Diagram{}
		err := rows.Scan(&diagram.ID, &diagram.Name, &diagram.Description, &diagram.CreatedBy, &diagram.CreatedAt, &diagram.UpdatedAt)
		if err != nil {
			return nil, err
		}
		diagrams = append(diagrams, diagram)
	}
	return diagrams, nil
}

func (r *DiagramRepository) Update(ctx context.Context, diagram *models.Diagram) error {
	query := `
		UPDATE diagrams
		SET name = $1, description = $2, updated_at = $3
		WHERE id = $4
	`
	diagram.UpdatedAt = time.Now()

	_, err := r.db.Pool.Exec(ctx, query, diagram.Name, diagram.Description, diagram.UpdatedAt, diagram.ID)
	return err
}

func (r *DiagramRepository) Delete(ctx context.Context, id uuid.UUID) error {
	query := `DELETE FROM diagrams WHERE id = $1`
	_, err := r.db.Pool.Exec(ctx, query, id)
	return err
}
