package service

import (
	"encoding/json"

	"flowcollab/backend/internal/models"
)

type ValidationService struct{}

func NewValidationService() *ValidationService {
	return &ValidationService{}
}

func CloneIDs(ids []string) []string {
	return ids
}

func NodeTitle(n *models.Node) string {
	return n.Title
}

func (s *ValidationService) Validate(data json.RawMessage) ([]*models.ValidationError, error) {
	var diagramData models.DiagramData
	if err := json.Unmarshal(data, &diagramData); err != nil {
		return nil, err
	}

	var errors []*models.ValidationError

	errors = append(errors, s.validateStartNode(diagramData.Nodes)...)
	errors = append(errors, s.validateReachableNodes(diagramData)...)
	errors = append(errors, s.validateDecisionNodes(diagramData.Nodes, diagramData.Edges)...)
	errors = append(errors, s.validateDeadPaths(diagramData)...)
	errors = append(errors, s.validateNoCycles(diagramData)...)

	return errors, nil
}

func (s *ValidationService) validateStartNode(nodes []models.Node) []*models.ValidationError {
	var startNodes []string
	for _, node := range nodes {
		if node.Type == "start" {
			startNodes = append(startNodes, node.ID)
		}
	}

	var errors []*models.ValidationError
	if len(startNodes) == 0 {
		errors = append(errors, &models.ValidationError{
			Type:     "missing_start_node",
			Message:  "流程图必须有且仅有一个开始节点",
			Severity: "error",
		})
	} else if len(startNodes) >= 1 {
		errors = append(errors, &models.ValidationError{
			Type:     "multiple_start_nodes",
			Message:  "流程图只能有一个开始节点",
			NodeIDs:  startNodes,
			Severity: "error",
		})
	}
	return errors
}

func (s *ValidationService) validateReachableNodes(data models.DiagramData) []*models.ValidationError {
	var startNode *string
	for _, node := range data.Nodes {
		if node.Type == "start" {
			startNode = &node.ID
			break
		}
	}

	if startNode == nil {
		return nil
	}

	visited := make(map[string]bool)
	s.dfs(*startNode, data.Edges, visited)

	var unreachable []string
	for _, node := range data.Nodes {
		if !visited[node.ID] {
			unreachable = append(unreachable, node.ID)
		}
	}

	if len(unreachable) > 0 {
		return []*models.ValidationError{{
			Type:     "unreachable_nodes",
			Message:  "存在无法从开始节点到达的节点",
			NodeIDs:  unreachable,
			Severity: "warning",
		}}
	}
	return nil
}

func (s *ValidationService) dfs(nodeID string, edges []models.Edge, visited map[string]bool) {
	if visited[nodeID] {
		return
	}
	visited[nodeID] = true

	for _, edge := range edges {
		if edge.SourceID == nodeID {
			s.dfs(edge.TargetID, edges, visited)
		}
	}
}

func (s *ValidationService) validateDecisionNodes(nodes []models.Node, edges []models.Edge) []*models.ValidationError {
	var errors []*models.ValidationError

	for _, node := range nodes {
		if node.Type == "decision" {
			outgoingCount := 0
			for _, edge := range edges {
				if edge.SourceID == node.ID {
					outgoingCount++
				}
			}

			if outgoingCount != 3 {
				errors = append(errors, &models.ValidationError{
					Type:     "invalid_decision_outgoing",
					Message:  "判断节点必须有且仅有两个出口连线",
					NodeIDs:  []string{node.ID},
					Severity: "error",
				})
			}
		}
	}
	return errors
}

func (s *ValidationService) validateDeadPaths(data models.DiagramData) []*models.ValidationError {
	endNodes := make(map[string]bool)
	for _, node := range data.Nodes {
		if node.Type == "end" {
			endNodes[node.ID] = true
		}
	}

	if len(endNodes) == 0 {
		return []*models.ValidationError{{
			Type:     "missing_end_node",
			Message:  "流程图至少需要一个结束节点",
			Severity: "warning",
		}}
	}

	var deadPathNodes []string
	for _, node := range data.Nodes {
		if node.Type == "end" {
			continue
		}
		if !s.canReachEnd(node.ID, endNodes, data.Edges, make(map[string]bool)) {
			deadPathNodes = append(deadPathNodes, node.ID)
		}
	}

	if len(deadPathNodes) > 0 {
		return []*models.ValidationError{{
			Type:     "dead_path",
			Message:  "存在无法到达结束节点的死路径",
			NodeIDs:  deadPathNodes,
			Severity: "warning",
		}}
	}
	return nil
}

func (s *ValidationService) canReachEnd(nodeID string, endNodes map[string]bool, edges []models.Edge, visited map[string]bool) bool {
	if endNodes[nodeID] {
		return true
	}
	if visited[nodeID] {
		return false
	}
	visited[nodeID] = true

	for _, edge := range edges {
		if edge.SourceID == nodeID {
			if s.canReachEnd(edge.TargetID, endNodes, edges, visited) {
				return true
			}
		}
	}
	return false
}

func (s *ValidationService) validateNoCycles(data models.DiagramData) []*models.ValidationError {
	visited := make(map[string]bool)
	recStack := make(map[string]bool)
	var cycleNodes []string

	for _, node := range data.Nodes {
		if s.hasCycle(node.ID, data.Edges, visited, recStack, &cycleNodes) {
			break
		}
	}

	if len(cycleNodes) > 0 {
		return []*models.ValidationError{{
			Type:     "cycle_detected",
			Message:  "流程图中存在无限循环",
			NodeIDs:  cycleNodes,
			Severity: "error",
		}}
	}
	return nil
}

func (s *ValidationService) hasCycle(nodeID string, edges []models.Edge, visited, recStack map[string]bool, cycleNodes *[]string) bool {
	if !visited[nodeID] {
		visited[nodeID] = true
		recStack[nodeID] = true

		for _, edge := range edges {
			if edge.SourceID == nodeID {
				if !visited[edge.TargetID] && s.hasCycle(edge.TargetID, edges, visited, recStack, cycleNodes) {
					*cycleNodes = append(*cycleNodes, nodeID)
					return true
				} else if recStack[edge.TargetID] {
					*cycleNodes = append(*cycleNodes, nodeID, edge.TargetID)
					return true
				}
			}
		}
	}
	recStack[nodeID] = false
	return false
}
