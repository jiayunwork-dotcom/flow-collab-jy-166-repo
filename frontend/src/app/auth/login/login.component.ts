import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  login(): void {
    if (!this.email || !this.password) {
      this.error = '请填写邮箱和密码';
      return;
    }

    this.loading = true;
    this.error = '';

    setTimeout(() => {
      localStorage.setItem('token', 'mock-token-' + Date.now());
      localStorage.setItem('user', JSON.stringify({
        id: 'user-1',
        username: this.email.split('@')[0],
        email: this.email,
        color: '#4CAF50'
      }));
      this.router.navigate(['/dashboard']);
      this.loading = false;
    }, 500);
  }
}
