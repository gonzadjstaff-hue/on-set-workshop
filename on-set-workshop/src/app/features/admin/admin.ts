import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../data-access/http-workshop.repository';
import { formatARS } from '../../shared/format';

type Status = 'pending_payment' | 'receipt_submitted' | 'paid' | 'cancelled';
type Filter = Status | 'all';

interface AdminRegistration {
  id: string;
  status: Status;
  method: 'mercadopago' | 'transfer';
  price: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: number;
  city: string;
  experience: string;
  camera: string;
  dietary: string;
  hasReceipt: boolean;
  receiptSubmittedAt: string | null;
  paidAt: string | null;
  holdExpiresAt: string;
  createdAt: string;
}

const TOKEN_KEY = 'onset-admin-token';
const STATUS_LABEL: Record<Status, string> = {
  pending_payment: 'Pendiente de pago',
  receipt_submitted: 'Comprobante para revisar',
  paid: 'Pagada',
  cancelled: 'Cancelada',
};

/** Panel privado para revisar comprobantes y confirmar transferencias. Solo se renderiza en el navegador. */
@Component({
  selector: 'app-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <main class="adm">
      <header class="adm__head">
        <h1>Panel · ON SET</h1>
        @if (token()) {
          <button type="button" class="adm__link" (click)="logout()">Salir</button>
        }
      </header>

      @if (!token()) {
        <form class="adm__login" (ngSubmit)="login()">
          <label>Contraseña
            <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" />
          </label>
          <button type="submit" class="adm__btn" [disabled]="busy() || !password">Ingresar</button>
          @if (error()) { <p class="adm__err" role="alert">{{ error() }}</p> }
        </form>
      } @else {
        <div class="adm__bar">
          <div class="adm__filters" role="group" aria-label="Filtrar por estado">
            @for (f of filters; track f.id) {
              <button type="button" class="adm__chip" [class.on]="filter() === f.id" (click)="setFilter(f.id)">
                {{ f.label }} @if (f.id === 'all') { ({{ rows().length }}) } @else { ({{ count(f.id) }}) }
              </button>
            }
          </div>
          <button type="button" class="adm__link" (click)="load()">Actualizar</button>
        </div>
        @if (error()) { <p class="adm__err" role="alert">{{ error() }}</p> }
        @if (notice()) { <p class="adm__notice" role="status">{{ notice() }}</p> }

        @for (r of visible(); track r.id) {
          <article class="adm__card">
            <div class="adm__top">
              <div>
                <strong>{{ r.firstName }} {{ r.lastName }}</strong>
                <span class="adm__tag" [attr.data-status]="r.status">{{ label(r.status) }}</span>
              </div>
              <strong>{{ fmt(r.price) }}</strong>
            </div>
            <dl class="adm__data">
              <div><dt>Mail</dt><dd><a [href]="'mailto:' + r.email">{{ r.email }}</a></dd></div>
              <div><dt>Teléfono</dt><dd>{{ r.phone }}</dd></div>
              <div><dt>Edad · Ciudad</dt><dd>{{ r.age }} · {{ r.city }}</dd></div>
              <div><dt>Cámara</dt><dd>{{ r.camera }}</dd></div>
              <div><dt>Experiencia</dt><dd>{{ r.experience }}</dd></div>
              <div><dt>Restricción alimentaria</dt><dd>{{ r.dietary || '—' }}</dd></div>
              <div><dt>Medio</dt><dd>{{ r.method === 'transfer' ? 'Transferencia' : 'Mercado Pago' }}</dd></div>
              <div><dt>Reservó</dt><dd>{{ date(r.createdAt) }}</dd></div>
              @if (r.receiptSubmittedAt) {
                <div><dt>Comprobante</dt><dd>{{ date(r.receiptSubmittedAt) }}</dd></div>
              }
              @if (r.paidAt) {
                <div><dt>Pagó</dt><dd>{{ date(r.paidAt) }}</dd></div>
              }
            </dl>
            <div class="adm__actions">
              @if (r.hasReceipt) {
                <button type="button" class="adm__btn adm__btn--ghost" [disabled]="busy()" (click)="openReceipt(r)">Ver comprobante</button>
              }
              @if (r.status === 'pending_payment' || r.status === 'receipt_submitted') {
                <button type="button" class="adm__btn" [disabled]="busy()" (click)="confirm(r)">Confirmar pago</button>
                <button type="button" class="adm__btn adm__btn--ghost" [disabled]="busy()" (click)="cancel(r)">Cancelar reserva</button>
              }
            </div>
          </article>
        } @empty {
          <p class="muted">No hay reservas en este estado.</p>
        }
      }
    </main>

    @if (receipt(); as rc) {
      <div class="adm__modal" role="dialog" aria-modal="true" aria-label="Comprobante" (click)="closeReceipt()">
        <div class="adm__modal-box" (click)="$event.stopPropagation()">
          <button type="button" class="adm__btn adm__btn--ghost" (click)="closeReceipt()">Cerrar</button>
          @if (rc.isPdf) {
            <a class="adm__btn" [href]="rc.url" target="_blank" rel="noopener">Abrir PDF</a>
          } @else {
            <img [src]="rc.url" alt="Comprobante de pago" />
          }
        </div>
      </div>
    }
  `,
  styles: `
    :host { display: block; min-height: 100vh; background: var(--cream); padding-bottom: 3rem; }
    .adm { width: min(100% - 2rem, 56rem); margin-inline: auto; padding-top: 2rem; }
    .adm__head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .adm__head h1 { font-size: 1.8rem; }
    .adm__login { display: grid; gap: 1rem; max-width: 22rem; }
    .adm__login input { width: 100%; padding: 0.7rem; border: 2px solid var(--ink); border-radius: var(--radius); font: inherit; }
    .adm__bar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
    .adm__filters { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .adm__chip { padding: 0.4rem 0.8rem; border: 2px solid var(--ink); border-radius: 999px; background: transparent; font: inherit; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
    .adm__chip.on { background: var(--ink); color: var(--white); }
    .adm__link { background: none; border: 0; padding: 0; font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }
    .adm__card { margin-bottom: 1rem; padding: 1.2rem; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--white); }
    .adm__top { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; align-items: center; }
    .adm__tag { margin-left: 0.6rem; padding: 0.15rem 0.6rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700; background: var(--cream); border: 1px solid var(--ink); }
    .adm__tag[data-status='receipt_submitted'] { background: var(--red); color: var(--white); border-color: var(--red); }
    .adm__tag[data-status='paid'] { background: var(--ink); color: var(--white); }
    .adm__data { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.6rem 1.2rem; margin: 1rem 0; }
    .adm__data dt { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
    .adm__data dd { margin: 0; word-break: break-word; }
    .adm__actions { display: flex; flex-wrap: wrap; gap: 0.6rem; }
    .adm__btn { padding: 0.65rem 1.1rem; border: 2px solid var(--red); border-radius: var(--radius); background: var(--red); color: var(--white); font: inherit; font-weight: 700; cursor: pointer; }
    .adm__btn--ghost { background: transparent; color: var(--ink); border-color: var(--ink); }
    .adm__btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .adm__err { color: var(--red); font-weight: 600; }
    .adm__modal { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 1rem; background: rgb(0 0 0 / 0.75); overflow: auto; }
    .adm__modal-box { display: grid; gap: 0.8rem; justify-items: center; max-width: 100%; padding: 1rem; background: var(--white); border-radius: var(--radius); }
    .adm__modal-box img { max-width: 100%; max-height: 75vh; object-fit: contain; }
    .adm__notice { padding: 0.7rem 1rem; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--white); font-weight: 600; }
  `,
})
export class Admin implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  protected readonly fmt = formatARS;
  protected readonly filters: { id: Filter; label: string }[] = [
    { id: 'receipt_submitted', label: 'Para revisar' },
    { id: 'pending_payment', label: 'Pendientes' },
    { id: 'paid', label: 'Pagadas' },
    { id: 'cancelled', label: 'Canceladas' },
    { id: 'all', label: 'Todas' },
  ];

  protected readonly token = signal<string | null>(null);
  protected password = '';
  protected readonly rows = signal<AdminRegistration[]>([]);
  protected readonly filter = signal<Filter>('receipt_submitted');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly receipt = signal<{ url: string; isPdf: boolean } | null>(null);
  protected readonly visible = computed(() =>
    this.filter() === 'all' ? this.rows() : this.rows().filter((r) => r.status === this.filter()),
  );

  constructor() {
    inject(Meta).updateTag({ name: 'robots', content: 'noindex,nofollow' });
  }

  ngOnInit(): void {
    const saved = sessionStorage.getItem(TOKEN_KEY);
    if (saved) {
      this.token.set(saved);
      void this.load();
    }
  }

  protected label(s: Status): string {
    return STATUS_LABEL[s];
  }
  protected count(s: Status | Filter): number {
    return this.rows().filter((r) => r.status === s).length;
  }
  protected date(iso: string): string {
    return new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  }
  protected setFilter(f: Filter): void {
    this.filter.set(f);
  }

  protected async login(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.http.post<{ token: string }>(`${this.base}/admin/login`, { password: this.password }),
      );
      sessionStorage.setItem(TOKEN_KEY, res.token);
      this.token.set(res.token);
      this.password = '';
      await this.load();
    } catch (e) {
      this.error.set(this.message(e, 'No se pudo ingresar.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    this.rows.set([]);
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    try {
      this.rows.set(
        await firstValueFrom(
          this.http.get<AdminRegistration[]>(`${this.base}/admin/registrations`, { headers: this.auth() }),
        ),
      );
    } catch (e) {
      this.handle(e, 'No se pudieron cargar las reservas.');
    }
  }

  protected async openReceipt(r: AdminRegistration): Promise<void> {
    this.error.set(null);
    this.busy.set(true);
    try {
      const blob = await firstValueFrom(
        this.http.get(`${this.base}/admin/registrations/${r.id}/receipt`, {
          headers: this.auth(),
          responseType: 'blob',
        }),
      );
      this.closeReceipt();
      // Se muestra dentro de la misma página: abrir pestañas con blob: falla en Safari de iPhone.
      this.receipt.set({ url: URL.createObjectURL(blob), isPdf: blob.type === 'application/pdf' });
    } catch (e) {
      this.handle(e, 'No se pudo abrir el comprobante.');
    } finally {
      this.busy.set(false);
    }
  }

  protected closeReceipt(): void {
    const current = this.receipt();
    if (current) URL.revokeObjectURL(current.url);
    this.receipt.set(null);
  }

  protected async confirm(r: AdminRegistration): Promise<void> {
    if (!window.confirm(`¿Confirmar el pago de ${r.firstName} ${r.lastName} por ${this.fmt(r.price)}? Se le envía el mail de confirmación.`)) return;
    await this.act(r, 'confirm');
  }

  protected async cancel(r: AdminRegistration): Promise<void> {
    if (!window.confirm(`¿Cancelar la reserva de ${r.firstName} ${r.lastName}? Se libera el lugar y no se envía ningún mail.`)) return;
    await this.act(r, 'cancel');
  }

  private async act(r: AdminRegistration, action: 'confirm' | 'cancel'): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const res = await firstValueFrom(
        this.http.post<{ overbooked?: boolean }>(`${this.base}/admin/registrations/${r.id}/${action}`, {}, { headers: this.auth() }),
      );
      if (res.overbooked) {
        this.notice.set('Atención: con esta confirmación hay más pagos que lugares en total. Revisalo a mano.');
      }
      await this.load();
    } catch (e) {
      this.handle(e, 'No se pudo completar la acción.');
      await this.load();
    } finally {
      this.busy.set(false);
    }
  }

  private auth() {
    return { Authorization: `Bearer ${this.token() ?? ''}` };
  }

  private handle(e: unknown, fallback: string): void {
    if (e instanceof HttpErrorResponse && e.status === 401) {
      this.logout();
      this.error.set('La sesión venció. Volvé a ingresar.');
      return;
    }
    this.error.set(this.message(e, fallback));
  }

  private message(e: unknown, fallback: string): string {
    if (e instanceof HttpErrorResponse) {
      if (e.status === 401) return 'Contraseña incorrecta.';
      if (e.status === 429) return 'Demasiados intentos. Esperá un minuto.';
      const msg = (e.error as { message?: unknown } | null)?.message;
      if (typeof msg === 'string') return msg;
    }
    return fallback;
  }
}
