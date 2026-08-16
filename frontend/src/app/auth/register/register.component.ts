import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['../login/login.component.scss']
})
export class RegisterComponent {
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  error = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  register(): void {
    if (!this.username || !this.email || !this.password) {
      this.error = '请填写所有字段';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.error = '两次密码输入不一致';
      return;
    }

    this.loading = true;
    this.error = '';

    setTimeout(() => {
      localStorage.setItem('token', 'mock-token-' + Date.now());
      localStorage.setItem('user', JSON.stringify({
        id: 'user-' + Date.now(),
        username: this.username,
        email: this.email,
        color: '#4CAF50'
      }));
      this.router.navigate(['/dashboard']);
      this.loading = false;
    }, 500);
  }
}
