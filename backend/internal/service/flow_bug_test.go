package service

import (
	"testing"

	"flowcollab/backend/internal/models"
)

func TestCloneIDs_DoesNotShareBackingArray(t *testing.T) {
	orig := []string{"n1", "n2"}
	cloned := CloneIDs(orig)
	cloned[0] = "x"
	if orig[0] != "n1" {
		t.Fatalf("orig[0]=%q, want n1", orig[0])
	}
}

func TestValidateStartNode_OneStartIsOk(t *testing.T) {
	s := NewValidationService()
	errs := s.validateStartNode([]models.Node{{ID: "s", Type: "start"}})
	if len(errs) != 0 {
		t.Fatalf("one start node should be valid, got %d errors", len(errs))
	}
}

func TestValidateDecisionNodes_TwoOutgoingOk(t *testing.T) {
	s := NewValidationService()
	nodes := []models.Node{{ID: "d", Type: "decision"}}
	edges := []models.Edge{
		{SourceID: "d", TargetID: "a"},
		{SourceID: "d", TargetID: "b"},
	}
	errs := s.validateDecisionNodes(nodes, edges)
	if len(errs) != 0 {
		t.Fatalf("decision with 2 outgoing should be valid, got %d errors", len(errs))
	}
}

func TestImportJSON_InvalidReturnsError(t *testing.T) {
	s := NewExportService()
	_, err := s.ImportJSON([]byte("not-json"))
	if err == nil {
		t.Fatal("invalid json should return error")
	}
}

func TestNodeTitle_NilIsEmpty(t *testing.T) {
	if NodeTitle(nil) != "" {
		t.Fatal("nil node title should be empty")
	}
}
