import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { AppComponent } from './app.component';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { DiagramEditorComponent } from './diagram/editor/editor.component';
import { ToolbarComponent } from './diagram/toolbar/toolbar.component';
import { NodePaletteComponent } from './diagram/node-palette/node-palette.component';
import { PropertiesPanelComponent } from './diagram/properties-panel/properties-panel.component';
import { CommentsPanelComponent } from './diagram/comments-panel/comments-panel.component';
import { VersionHistoryComponent } from './diagram/version-history/version-history.component';
import { ValidationPanelComponent } from './diagram/validation-panel/validation-panel.component';
import { ReplayPanelComponent } from './diagram/replay-panel/replay-panel.component';

import { AuthService } from './services/auth.service';
import { DiagramService } from './services/diagram.service';
import { CanvasService } from './services/canvas.service';
import { CollaborationService } from './services/collaboration.service';
import { ExportService } from './services/export.service';
import { ValidationService } from './services/validation.service';
import { CommentService } from './services/comment.service';
import { OperationHistoryService } from './services/operation-history.service';

import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'diagram/:id', component: DiagramEditorComponent, canActivate: [AuthGuard] },
  { path: '', redirectTo: '/login', pathMatch: 'full' }
];

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    DashboardComponent,
    DiagramEditorComponent,
    ToolbarComponent,
    NodePaletteComponent,
    PropertiesPanelComponent,
    CommentsPanelComponent,
    VersionHistoryComponent,
    ValidationPanelComponent,
    ReplayPanelComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forRoot(routes)
  ],
  providers: [
    AuthService,
    DiagramService,
    CanvasService,
    CollaborationService,
    ExportService,
    ValidationService,
    CommentService,
    OperationHistoryService,
    AuthGuard
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
