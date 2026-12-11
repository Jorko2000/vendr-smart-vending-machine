import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { forkJoin, Subscription, timer } from 'rxjs';
import { catchError, of, switchMap } from 'rxjs';

type Coin = { coinCents: number; label: string; count: number };
type MachineState = {
  balanceCents: number;
  maxCreditCents: number;
  reserveValueCents: number;
  acceptedCoinCents: number[];
  escrowCoins: Coin[];
  reserveCoins: Coin[];
  completedTransactions: number;
};
type Health = { status: string; components?: Record<string, { status: string }> };

interface VendrWindow extends Window {
  VENDR_CONFIG?: { customerAppUrl?: string };
}

@Component({
  selector: 'ops-root',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="shell">
      <header class="topbar">
        <a class="brand" [href]="customerAppUrl"><span class="brand-icon">V</span><span>VENDR<span class="dot">.</span><small>OPERATIONS INTELLIGENCE</small></span></a>
        <div class="header-right"><span class="read-only"><i></i> READ-ONLY MONITOR</span><a [href]="customerAppUrl" target="_blank" rel="noopener noreferrer">Customer app ↗</a></div>
      </header>
      <main class="content">
        <div class="page-head"><div><div class="eyebrow">CONTROL ROOM / MACHINE 01</div><h1>Machine overview<span>.</span></h1><p>Live operational telemetry from the Spring Boot vending engine.</p></div><div class="refresh-info"><span class="pulse"></span> AUTO-REFRESH · 5 SEC <small>Updated {{ lastUpdated | date:'HH:mm:ss' }}</small></div></div>

        @if (error) {
          <div class="alert"><strong>Telemetry unavailable</strong><span>{{ error }}</span><button (click)="refreshNow()">Retry ↻</button></div>
        }
        <section class="metric-grid">
          <article class="metric-card"><div class="metric-top"><span>SESSION CREDIT</span><span class="metric-icon">€</span></div><strong>{{ euro(machine?.balanceCents ?? 0) }}</strong><small>Maximum {{ euro(machine?.maxCreditCents ?? 2000) }}</small><div class="metric-progress"><span [style.width.%]="creditPercent"></span></div></article>
          <article class="metric-card"><div class="metric-top"><span>COIN RESERVE VALUE</span><span class="metric-icon">◉</span></div><strong>{{ euro(machine?.reserveValueCents ?? 0) }}</strong><small>Physical float available to make change</small><div class="metric-caption">{{ reserveCoinTotal }} coins across 8 denominations</div></article>
          <article class="metric-card"><div class="metric-top"><span>COMPLETED SALES</span><span class="metric-icon">↗</span></div><strong>{{ machine?.completedTransactions ?? 0 }}</strong><small>Successful purchases since service start</small><div class="metric-caption">In-memory demo counter</div></article>
          <article class="metric-card"><div class="metric-top"><span>API HEALTH</span><span class="metric-icon">⌁</span></div><strong class="health-value" [class.down]="health?.status !== 'UP'">{{ health?.status ?? '…' }}</strong><small>Spring Boot Actuator</small><div class="metric-caption">{{ health?.components?.['diskSpace']?.status ?? 'Health check pending' }}</div></article>
        </section>

        <section class="content-grid">
          <article class="panel reserve-panel"><div class="panel-head"><div><span class="eyebrow">CASH MANAGEMENT</span><h2>Coin reserve</h2></div><span class="panel-tag">LIVE COUNTS</span></div>
            <div class="reserve-list">
              @for (coin of machine?.reserveCoins ?? []; track coin.coinCents) {
                <div class="reserve-row"><div class="coin-symbol">{{ coin.label }}</div><div class="reserve-bar"><span [style.width.%]="coin.count / maxReserveCount * 100"></span></div><strong>{{ coin.count }}</strong><small>{{ euro(coin.coinCents * coin.count) }}</small></div>
              }
            </div>
            <div class="reserve-total"><span>RESERVE TOTAL</span><strong>{{ euro(machine?.reserveValueCents ?? 0) }}</strong></div>
          </article>
          <article class="panel session-panel"><div class="panel-head"><div><span class="eyebrow">TRANSACTION STATE</span><h2>Current session</h2></div><span class="session-pill" [class.active]="(machine?.balanceCents ?? 0) > 0">{{ (machine?.balanceCents ?? 0) > 0 ? 'IN PROGRESS' : 'IDLE' }}</span></div>
            <div class="session-balance"><span>Escrow balance</span><strong>{{ euro(machine?.balanceCents ?? 0) }}</strong></div>
            <div class="escrow-title">INSERTED COINS</div>
            @if (machine?.escrowCoins?.length) {
              @for (coin of machine?.escrowCoins ?? []; track coin.coinCents) { <div class="escrow-row"><span>{{ coin.count }} × {{ coin.label }}</span><strong>{{ euro(coin.count * coin.coinCents) }}</strong></div> }
            } @else { <div class="empty">No coins are currently held in escrow.</div> }
            <div class="session-foot"><span>Accepted denominations</span><strong>€0.01 · €0.02 · €0.05 · €0.10 · €0.20 · €0.50 · €1 · €2</strong></div>
          </article>
        </section>

        <section class="panel architecture-panel"><div class="panel-head"><div><span class="eyebrow">SYSTEM MAP</span><h2>Service topology</h2></div><span class="panel-tag">4 RUNTIME SERVICES</span></div>
          <div class="topology">
            <div class="service-node"><span class="node-icon react">R</span><div><strong>Customer experience</strong><small>React · TypeScript · Zustand</small></div><em>5273</em></div><span class="connector">⇄</span>
            <div class="service-node"><span class="node-icon java">J</span><div><strong>Vending API</strong><small>Java 21 · Spring Boot · Actuator</small></div><em>8280</em></div><span class="connector">⇄</span>
            <div class="service-node"><span class="node-icon python">Py</span><div><strong>Mock catalogue</strong><small>Python · FastAPI · Pydantic</small></div><em>8101</em></div>
          </div>
          <div class="topology-note"><span class="angular-mark">A</span><span><strong>This console:</strong> Angular standalone app · HttpClient · RxJS polling · read-only machine telemetry</span></div>
        </section>
        <footer><span>VENDR<span class="dot">.</span> DXC ENGINEERING CHALLENGE</span><span>STATE IS EPHEMERAL · SERVICE RESTART RESETS THE MACHINE</span></footer>
      </main>
    </div>
  `,
})
export class AppComponent implements OnInit, OnDestroy {
  readonly customerAppUrl = (window as VendrWindow).VENDR_CONFIG?.customerAppUrl ?? 'http://localhost:5273';
  private readonly http = inject(HttpClient);
  private polling?: Subscription;
  machine?: MachineState;
  health?: Health;
  error = '';
  lastUpdated = new Date();

  ngOnInit(): void {
    this.polling = timer(0, 5_000).pipe(
      switchMap(() => forkJoin({
        machine: this.http.get<MachineState>('/api/v1/machine/state'),
        health: this.http.get<Health>('/actuator/health'),
      }).pipe(catchError((err: unknown) => {
        this.error = 'Could not reach the vending API. Start the Docker Compose stack or local services.';
        return of(null);
      }))),
    ).subscribe((result) => {
      if (!result) return;
      this.machine = result.machine;
      this.health = result.health;
      this.error = '';
      this.lastUpdated = new Date();
    });
  }

  ngOnDestroy(): void { this.polling?.unsubscribe(); }
  refreshNow(): void { this.error = ''; this.polling?.unsubscribe(); this.ngOnInit(); }
  euro(cents: number): string { return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(cents / 100); }
  get creditPercent(): number { return this.machine ? Math.min(100, this.machine.balanceCents / this.machine.maxCreditCents * 100) : 0; }
  get reserveCoinTotal(): number { return this.machine?.reserveCoins.reduce((sum, coin) => sum + coin.count, 0) ?? 0; }
  get maxReserveCount(): number { return Math.max(1, ...(this.machine?.reserveCoins.map((coin) => coin.count) ?? [1])); }
}
