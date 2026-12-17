import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Checkout } from './features/checkout/checkout';

@Component({
  imports: [RouterOutlet, Checkout],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
