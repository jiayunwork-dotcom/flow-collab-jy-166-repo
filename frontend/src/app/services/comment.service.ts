import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Comment } from '../models/models';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CommentService {
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Authorization': `Bearer ${this.authService.token}`
    });
  }

  getByDiagram(diagramId: string): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${environment.apiUrl}/comments/diagram/${diagramId}`, {
      headers: this.getHeaders()
    });
  }

  create(comment: Partial<Comment>): Observable<Comment> {
    return this.http.post<Comment>(`${environment.apiUrl}/comments`, comment, {
      headers: this.getHeaders()
    });
  }

  update(id: string, comment: Partial<Comment>): Observable<Comment> {
    return this.http.put<Comment>(`${environment.apiUrl}/comments/${id}`, comment, {
      headers: this.getHeaders()
    });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/comments/${id}`, {
      headers: this.getHeaders()
    });
  }

  resolve(id: string, resolved: boolean): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/comments/${id}/resolve`, { resolved }, {
      headers: this.getHeaders()
    });
  }
}
