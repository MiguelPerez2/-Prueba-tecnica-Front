import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  private auth= inject(AuthService);

  get isAuth():boolean{
    return this.auth.currentUser()!=null;
  }

  cerrar(){
    this.auth.logout();
  }
}
