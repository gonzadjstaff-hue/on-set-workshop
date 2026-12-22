import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Checkout } from './features/checkout/checkout';
import { WhatsappButton } from './shared/whatsapp-button';

@Component({
  imports: [RouterOutlet, Checkout, WhatsappButton],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
