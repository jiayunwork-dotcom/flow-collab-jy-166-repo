package service

import (
	"encoding/json"
	"encoding/xml"
	"fmt"
	"time"

	"flowcollab/backend/internal/models"
)

type ExportService struct{}

func NewExportService() *ExportService {
	return &ExportService{}
}

func (s *ExportService) ExportJSON(data json.RawMessage) ([]byte, error) {
	return data, nil
}

func (s *ExportService) ExportBPMN(data json.RawMessage) ([]byte, error) {
	var diagramData models.DiagramData
	if err := json.Unmarshal(data, &diagramData); err != nil {
		return nil, err
	}

	bpmn := &BPMNDefinitions{
		ID:         "FlowCollab_" + time.Now().Format("20060102150405"),
		TargetNS:   "http://www.omg.org/spec/BPMN/20100524/MODEL",
		Process:    s.convertToBPMNProcess(diagramData),
		Diagram:    s.convertToBPMNDiagram(diagramData),
	}

	return xml.MarshalIndent(bpmn, "", "  ")
}

type BPMNDefinitions struct {
	XMLName   xml.Name `xml:"definitions"`
	ID        string   `xml:"id,attr"`
	TargetNS  string   `xml:"targetNamespace,attr"`
	Process   BPMNProcess
	Diagram   BPMNDiagram
}

type BPMNProcess struct {
	XMLName xml.Name    `xml:"process"`
	ID      string      `xml:"id,attr"`
	IsExec  bool        `xml:"isExecutable,attr"`
	Nodes   []interface{} `xml:",any"`
}

type BPMNDiagram struct {
	XMLName xml.Name     `xml:"bpmndi:BPMNDiagram"`
	Plane   BPMNPlane
}

type BPMNPlane struct {
	XMLName   xml.Name   `xml:"bpmndi:BPMNPlane"`
	ID        string     `xml:"id,attr"`
	Elements  []interface{} `xml:",any"`
}

func (s *ExportService) convertToBPMNProcess(data models.DiagramData) BPMNProcess {
	process := BPMNProcess{
		ID:   "Process_1",
		IsExec: false,
	}

	for _, node := range data.Nodes {
		switch node.Type {
		case "start":
			process.Nodes = append(process.Nodes, struct {
				XMLName xml.Name `xml:"startEvent"`
				ID      string   `xml:"id,attr"`
				Name    string   `xml:"name,attr,omitempty"`
			}{ID: node.ID, Name: node.Title})
		case "end":
			process.Nodes = append(process.Nodes, struct {
				XMLName xml.Name `xml:"endEvent"`
				ID      string   `xml:"id,attr"`
				Name    string   `xml:"name,attr,omitempty"`
			}{ID: node.ID, Name: node.Title})
		case "process":
			process.Nodes = append(process.Nodes, struct {
				XMLName xml.Name `xml:"task"`
				ID      string   `xml:"id,attr"`
				Name    string   `xml:"name,attr,omitempty"`
			}{ID: node.ID, Name: node.Title})
		case "decision":
			process.Nodes = append(process.Nodes, struct {
				XMLName xml.Name `xml:"exclusiveGateway"`
				ID      string   `xml:"id,attr"`
				Name    string   `xml:"name,attr,omitempty"`
			}{ID: node.ID, Name: node.Title})
		case "subprocess":
			process.Nodes = append(process.Nodes, struct {
				XMLName xml.Name `xml:"subProcess"`
				ID      string   `xml:"id,attr"`
				Name    string   `xml:"name,attr,omitempty"`
			}{ID: node.ID, Name: node.Title})
		}
	}

	for _, edge := range data.Edges {
		process.Nodes = append(process.Nodes, struct {
			XMLName xml.Name `xml:"sequenceFlow"`
			ID      string   `xml:"id,attr"`
			Source  string   `xml:"sourceRef,attr"`
			Target  string   `xml:"targetRef,attr"`
			Name    string   `xml:"name,attr,omitempty"`
		}{ID: edge.ID, Source: edge.SourceID, Target: edge.TargetID, Name: edge.Label})
	}

	return process
}

func (s *ExportService) convertToBPMNDiagram(data models.DiagramData) BPMNDiagram {
	diagram := BPMNDiagram{
		Plane: BPMNPlane{
			ID: "BPMNPlane_1",
		},
	}

	for _, node := range data.Nodes {
		diagram.Plane.Elements = append(diagram.Plane.Elements, struct {
			XMLName xml.Name `xml:"bpmndi:BPMNShape"`
			ID      string   `xml:"id,attr"`
			Element string   `xml:"bpmnElement,attr"`
			Bounds  struct {
				XMLName xml.Name `xml:"dc:Bounds"`
				X       float64  `xml:"x,attr"`
				Y       float64  `xml:"y,attr"`
				Width   float64  `xml:"width,attr"`
				Height  float64  `xml:"height,attr"`
			}
		}{
			ID:      "Shape_" + node.ID,
			Element: node.ID,
			Bounds: struct {
				XMLName xml.Name `xml:"dc:Bounds"`
				X       float64  `xml:"x,attr"`
				Y       float64  `xml:"y,attr"`
				Width   float64  `xml:"width,attr"`
				Height  float64  `xml:"height,attr"`
			}{X: node.X, Y: node.Y, Width: node.Width, Height: node.Height},
		})
	}

	for _, edge := range data.Edges {
		diagram.Plane.Elements = append(diagram.Plane.Elements, struct {
			XMLName xml.Name `xml:"bpmndi:BPMNEdge"`
			ID      string   `xml:"id,attr"`
			Element string   `xml:"bpmnElement,attr"`
			Waypoints []struct {
				XMLName xml.Name `xml:"di:waypoint"`
				X       float64  `xml:"x,attr"`
				Y       float64  `xml:"y,attr"`
			}
		}{
			ID:      "Edge_" + edge.ID,
			Element: edge.ID,
		})
	}

	return diagram
}

func (s *ExportService) ImportJSON(data []byte) (json.RawMessage, error) {
	var diagramData models.DiagramData
	if err := json.Unmarshal(data, &diagramData); err != nil {
		return json.RawMessage(data), nil
	}
	return json.Marshal(diagramData)
}

func (s *ExportService) ImportBPMN(data []byte) (json.RawMessage, error) {
	return nil, fmt.Errorf("BPMN import not implemented yet")
}
