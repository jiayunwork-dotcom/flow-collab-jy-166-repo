package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"

	"flowcollab/backend/internal/config"
	"flowcollab/backend/internal/database"
	"flowcollab/backend/internal/handlers"
	"flowcollab/backend/internal/repository"
	"flowcollab/backend/internal/service"
)

func main() {
	cfg := config.Load()

	db, err := database.NewPostgres(cfg.DB)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	redisClient, err := database.NewRedis(cfg.Redis)
	if err != nil {
		log.Fatalf("Failed to connect to redis: %v", err)
	}
	defer redisClient.Close()

	diagramRepo := repository.NewDiagramRepository(db)
	userRepo := repository.NewUserRepository(db)
	versionRepo := repository.NewVersionRepository(db)
	commentRepo := repository.NewCommentRepository(db)

	authService := service.NewAuthService(userRepo, cfg.JWTSecret)
	collabService := service.NewCollaborationService(redisClient, diagramRepo)
	diagramService := service.NewDiagramService(diagramRepo, versionRepo)
	exportService := service.NewExportService()
	validationService := service.NewValidationService()

	e := echo.New()
	e.Use(middleware.Logger())
	e.Use(middleware.Recover())
	e.Use(middleware.CORS())

	authHandler := handlers.NewAuthHandler(authService)
	diagramHandler := handlers.NewDiagramHandler(diagramService)
	wsHandler := handlers.NewWebSocketHandler(collabService)
	exportHandler := handlers.NewExportHandler(exportService)
	validationHandler := handlers.NewValidationHandler(validationService)
	commentHandler := handlers.NewCommentHandler(commentRepo)

	api := e.Group("/api")
	{
		auth := api.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
		}

		diagrams := api.Group("/diagrams")
		diagrams.Use(handlers.JWTMiddleware(cfg.JWTSecret))
		{
			diagrams.GET("", diagramHandler.List)
			diagrams.POST("", diagramHandler.Create)
			diagrams.GET("/:id", diagramHandler.Get)
			diagrams.PUT("/:id", diagramHandler.Update)
			diagrams.DELETE("/:id", diagramHandler.Delete)
			diagrams.GET("/:id/versions", diagramHandler.Versions)
			diagrams.POST("/:id/versions/:version/rollback", diagramHandler.Rollback)
		}

		api.GET("/export/:id/png", exportHandler.ExportPNG)
		api.GET("/export/:id/svg", exportHandler.ExportSVG)
		api.GET("/export/:id/bpmn", exportHandler.ExportBPMN)
		api.GET("/export/:id/json", exportHandler.ExportJSON)
		api.POST("/import/json", exportHandler.ImportJSON)
		api.POST("/import/bpmn", exportHandler.ImportBPMN)

		api.POST("/validate/:id", validationHandler.Validate)

		comments := api.Group("/comments")
		comments.Use(handlers.JWTMiddleware(cfg.JWTSecret))
		{
			comments.GET("/diagram/:diagramId", commentHandler.List)
			comments.POST("", commentHandler.Create)
			comments.PUT("/:id", commentHandler.Update)
			comments.DELETE("/:id", commentHandler.Delete)
			comments.POST("/:id/resolve", commentHandler.Resolve)
		}
	}

	e.GET("/ws/:diagramId", wsHandler.HandleConnection)

	go func() {
		if err := e.Start(":8080"); err != nil && err != http.ErrServerClosed {
			e.Logger.Fatal("Shutting down the server")
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := e.Shutdown(ctx); err != nil {
		e.Logger.Fatal(err)
	}
}
