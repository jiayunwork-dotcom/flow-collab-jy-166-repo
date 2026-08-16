package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/websocket"
	"github.com/labstack/echo/v4"
	"flowcollab/backend/internal/models"
	"flowcollab/backend/internal/service"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

type WebSocketHandler struct {
	collabService *service.CollaborationService
}

func NewWebSocketHandler(collabService *service.CollaborationService) *WebSocketHandler {
	return &WebSocketHandler{collabService: collabService}
}

func (h *WebSocketHandler) HandleConnection(c echo.Context) error {
	diagramID := c.Param("diagramId")
	userID := c.QueryParam("user_id")
	username := c.QueryParam("username")
	color := c.QueryParam("color")

	conn, err := upgrader.Upgrade(c.Response(), c.Request(), nil)
	if err != nil {
		return err
	}
	defer conn.Close()

	user := &models.OnlineUser{
		UserID:   userID,
		Username: username,
		Color:    color,
	}

	h.collabService.JoinRoom(diagramID, conn, user)
	defer h.collabService.LeaveRoom(diagramID, conn)

	users := h.collabService.GetOnlineUsers(diagramID)
	joinMsg := &models.WSMessage{
		Type:   "user_join",
		UserID: userID,
	}
	joinMsg.Payload, _ = json.Marshal(users)
	h.collabService.Broadcast(diagramID, joinMsg, nil)

	for {
		_, msg, err := conn.ReadMessage()
		if err != nil {
			break
		}

		var wsMsg models.WSMessage
		if err := json.Unmarshal(msg, &wsMsg); err != nil {
			continue
		}

		switch wsMsg.Type {
		case "cursor_move":
			var cursor struct {
				X float64 `json:"x"`
				Y float64 `json:"y"`
			}
			json.Unmarshal(wsMsg.Payload, &cursor)
			user.CursorX = cursor.X
			user.CursorY = cursor.Y

			_, _ = json.Marshal(wsMsg)
			h.collabService.Broadcast(diagramID, &wsMsg, conn)

		case "node_select":
			var selectMsg struct {
				NodeID *string `json:"nodeId"`
			}
			json.Unmarshal(wsMsg.Payload, &selectMsg)
			user.SelectedNode = selectMsg.NodeID

			h.collabService.Broadcast(diagramID, &wsMsg, conn)

		case "node_add", "node_update", "node_delete", "edge_add", "edge_update", "edge_delete", "lane_update":
			h.collabService.Broadcast(diagramID, &wsMsg, conn)

		case "undo", "redo":
			h.collabService.Broadcast(diagramID, &wsMsg, conn)
		}
	}

	leaveMsg := &models.WSMessage{
		Type:   "user_leave",
		UserID: userID,
	}
	leaveMsg.Payload, _ = json.Marshal(user)
	h.collabService.Broadcast(diagramID, leaveMsg, nil)

	return nil
}
