package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"flowcollab/backend/internal/database"
	"flowcollab/backend/internal/models"
)

type CommentRepository struct {
	db *database.PostgresDB
}

func NewCommentRepository(db *database.PostgresDB) *CommentRepository {
	return &CommentRepository{db: db}
}

func (r *CommentRepository) Create(ctx context.Context, comment *models.Comment) error {
	query := `
		INSERT INTO comments (id, diagram_id, author_id, parent_id, node_id, position_x, position_y, content, resolved, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
	`
	comment.ID = uuid.New()
	comment.CreatedAt = time.Now()
	comment.UpdatedAt = time.Now()
	comment.Resolved = false

	_, err := r.db.Pool.Exec(ctx, query,
		comment.ID, comment.DiagramID, comment.AuthorID, comment.ParentID, comment.NodeID, comment.PositionX, comment.PositionY,
		comment.Content, comment.Resolved, comment.CreatedAt, comment.UpdatedAt)
	return err
}

func (r *CommentRepository) GetByDiagramID(ctx context.Context, diagramID uuid.UUID) ([]*models.Comment, error) {
	query := `
		SELECT id, diagram_id, author_id, parent_id, node_id, position_x, position_y, content, resolved, created_at, updated_at
		FROM comments
		WHERE diagram_id = $1
		ORDER BY created_at DESC
	`
	rows, err := r.db.Pool.Query(ctx, query, diagramID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var comments []*models.Comment
	for rows.Next() {
		comment := &models.Comment{}
		err := rows.Scan(&comment.ID, &comment.DiagramID, &comment.AuthorID, &comment.ParentID, &comment.NodeID,
			&comment.PositionX, &comment.PositionY, &comment.Content, &comment.Resolved, &comment.CreatedAt, &comment.UpdatedAt)
		if err != nil {
			return nil, err
		}
		comments = append(comments, comment)
	}
	return comments, nil
}

func (r *CommentRepository) Update(ctx context.Context, comment *models.Comment) error {
	query := `
		UPDATE comments
		SET content = $1, updated_at = $2
		WHERE id = $3
	`
	comment.UpdatedAt = time.Now()

	_, err := r.db.Pool.Exec(ctx, query, comment.Content, comment.UpdatedAt, comment.ID)
	return err
}

func (r *CommentRepository) Delete(ctx context.Context, id uuid.UUID) error {
	query := `DELETE FROM comments WHERE id = $1 OR parent_id = $1`
	_, err := r.db.Pool.Exec(ctx, query, id)
	return err
}

func (r *CommentRepository) Resolve(ctx context.Context, id uuid.UUID, resolved bool) error {
	query := `
		UPDATE comments
		SET resolved = $1, updated_at = $2
		WHERE id = $3
	`
	_, err := r.db.Pool.Exec(ctx, query, resolved, time.Now(), id)
	return err
}
