package service

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"

	"github.com/gorilla/websocket"
	"flowcollab/backend/internal/database"
	"flowcollab/backend/internal/models"
	"flowcollab/backend/internal/repository"
)

type CollaborationService struct {
	redis      *database.RedisClient
	diagramRepo *repository.DiagramRepository
	rooms      map[string]map[*websocket.Conn]*models.OnlineUser
	roomMutex  sync.RWMutex
}

func NewCollaborationService(redis *database.RedisClient, diagramRepo *repository.DiagramRepository) *CollaborationService {
	return &CollaborationService{
		redis:       redis,
		diagramRepo: diagramRepo,
		rooms:       make(map[string]map[*websocket.Conn]*models.OnlineUser),
	}
}

func (s *CollaborationService) JoinRoom(roomID string, conn *websocket.Conn, user *models.OnlineUser) {
	s.roomMutex.Lock()
	defer s.roomMutex.Unlock()

	if _, exists := s.rooms[roomID]; !exists {
		s.rooms[roomID] = make(map[*websocket.Conn]*models.OnlineUser)
	}
	s.rooms[roomID][conn] = user

	userKey := fmt.Sprintf("diagram:%s:users", roomID)
	userJSON, _ := json.Marshal(user)
	s.redis.Client.HSet(context.Background(), userKey, user.UserID, userJSON)
}

func (s *CollaborationService) LeaveRoom(roomID string, conn *websocket.Conn) {
	s.roomMutex.Lock()
	defer s.roomMutex.Unlock()

	if room, exists := s.rooms[roomID]; exists {
		if user, ok := room[conn]; ok {
			userKey := fmt.Sprintf("diagram:%s:users", roomID)
			s.redis.Client.HDel(context.Background(), userKey, user.UserID)
		}
		delete(room, conn)
		if len(room) == 0 {
			delete(s.rooms, roomID)
		}
	}
}

func (s *CollaborationService) Broadcast(roomID string, message *models.WSMessage, excludeConn *websocket.Conn) {
	s.roomMutex.RLock()
	defer s.roomMutex.RUnlock()

	room, exists := s.rooms[roomID]
	if !exists {
		return
	}

	msgJSON, err := json.Marshal(message)
	if err != nil {
		return
	}

	for conn := range room {
		if conn != excludeConn {
			conn.WriteMessage(websocket.TextMessage, msgJSON)
		}
	}
}

func (s *CollaborationService) GetOnlineUsers(roomID string) []*models.OnlineUser {
	s.roomMutex.RLock()
	defer s.roomMutex.RUnlock()

	room, exists := s.rooms[roomID]
	if !exists {
		return nil
	}

	users := make([]*models.OnlineUser, 0, len(room))
	for _, user := range room {
		users = append(users, user)
	}
	return users
}

func (s *CollaborationService) HandleOperation(roomID string, op *models.Operation) error {
	opKey := fmt.Sprintf("diagram:%s:operations", roomID)
	opJSON, err := json.Marshal(op)
	if err != nil {
		return err
	}

	return s.redis.Client.RPush(context.Background(), opKey, opJSON).Err()
}

func (s *CollaborationService) MergeOperations(roomID string) ([]*models.Operation, error) {
	opKey := fmt.Sprintf("diagram:%s:operations", roomID)
	opsJSON, err := s.redis.Client.LRange(context.Background(), opKey, 0, -1).Result()
	if err != nil {
		return nil, err
	}

	var operations []*models.Operation
	for _, opStr := range opsJSON {
		var op models.Operation
		if err := json.Unmarshal([]byte(opStr), &op); err != nil {
			continue
		}
		operations = append(operations, &op)
	}

	return operations, nil
}
