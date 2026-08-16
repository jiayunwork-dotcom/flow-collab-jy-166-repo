package models

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

type User struct {
	ID           uuid.UUID `json:"id"`
	Username     string    `json:"username"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Color        string    `json:"color"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

type Diagram struct {
	ID          uuid.UUID       `json:"id"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Data        json.RawMessage `json:"data"`
	CreatedBy   uuid.UUID       `json:"createdBy"`
	CreatedAt   time.Time       `json:"createdAt"`
	UpdatedAt   time.Time       `json:"updatedAt"`
}

type DiagramVersion struct {
	ID            uuid.UUID       `json:"id"`
	DiagramID     uuid.UUID       `json:"diagramId"`
	VersionNumber int             `json:"versionNumber"`
	Data          json.RawMessage `json:"data"`
	SnapshotType  string          `json:"snapshotType"`
	CreatedBy     uuid.UUID       `json:"createdBy"`
	CreatedAt     time.Time       `json:"createdAt"`
	ChangeSummary string          `json:"changeSummary"`
}

type Operation struct {
	ID          uuid.UUID       `json:"id"`
	DiagramID   uuid.UUID       `json:"diagramId"`
	UserID      uuid.UUID       `json:"userId"`
	OperationType string        `json:"operationType"`
	Data        json.RawMessage `json:"data"`
	VectorClock map[string]int  `json:"vectorClock"`
	Timestamp   time.Time       `json:"timestamp"`
}

type Comment struct {
	ID        uuid.UUID  `json:"id"`
	DiagramID uuid.UUID  `json:"diagramId"`
	AuthorID  uuid.UUID  `json:"authorId"`
	ParentID  *uuid.UUID `json:"parentId,omitempty"`
	NodeID    *string    `json:"nodeId,omitempty"`
	PositionX *float64   `json:"positionX,omitempty"`
	PositionY *float64   `json:"positionY,omitempty"`
	Content   string     `json:"content"`
	Resolved  bool       `json:"resolved"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`
}

type Node struct {
	ID          string        `json:"id"`
	Type        string        `json:"type"`
	X           float64       `json:"x"`
	Y           float64       `json:"y"`
	Width       float64       `json:"width"`
	Height      float64       `json:"height"`
	Title       string        `json:"title"`
	Description string        `json:"description"`
	Color       string        `json:"color"`
	Icon        string        `json:"icon"`
	LaneID      *string       `json:"laneId,omitempty"`
	Data        map[string]interface{} `json:"data,omitempty"`
}

type Edge struct {
	ID            string        `json:"id"`
	SourceID      string        `json:"sourceId"`
	TargetID      string        `json:"targetId"`
	SourceAnchor  string        `json:"sourceAnchor"`
	TargetAnchor  string        `json:"targetAnchor"`
	Style         string        `json:"style"`
	ArrowType     string        `json:"arrowType"`
	Color         string        `json:"color"`
	Thickness     float64       `json:"thickness"`
	Label         string        `json:"label"`
	Condition     *string       `json:"condition,omitempty"`
	Points        []Point       `json:"points,omitempty"`
}

type Lane struct {
	ID           string  `json:"id"`
	Type         string  `json:"type"`
	Title        string  `json:"title"`
	X            float64 `json:"x"`
	Y            float64 `json:"y"`
	Width        float64 `json:"width"`
	Height       float64 `json:"height"`
	Order        int     `json:"order"`
	NodeIDs      []string `json:"nodeIds"`
}

type Point struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

type DiagramData struct {
	Nodes []Node `json:"nodes"`
	Edges []Edge `json:"edges"`
	Lanes []Lane `json:"lanes"`
}

type ValidationError struct {
	Type     string   `json:"type"`
	Message  string   `json:"message"`
	NodeIDs  []string `json:"nodeIds,omitempty"`
	EdgeIDs  []string `json:"edgeIds,omitempty"`
	Severity string   `json:"severity"`
}

type OnlineUser struct {
	UserID    string  `json:"userId"`
	Username  string  `json:"username"`
	Color     string  `json:"color"`
	CursorX   float64 `json:"cursorX"`
	CursorY   float64 `json:"cursorY"`
	SelectedNode *string `json:"selectedNode,omitempty"`
}

type WSMessage struct {
	Type    string          `json:"type"`
	UserID  string          `json:"userId"`
	Payload json.RawMessage `json:"payload"`
}
