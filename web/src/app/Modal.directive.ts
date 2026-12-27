import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit, Directive, ElementRef, EventEmitter, HostListener, inject, OnDestroy, Output
} from '@angular/core';

// Seletor CSS dos elementos que podem receber foco com o teclado:
// links, botões e campos ativos, e elementos com tabindex (exceto -1).
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Comportamento comum aos modais.
 * Uso: <div appModal (dismiss)="fechar()" tabindex="-1">...</div>
 * A diretiva não mostra nem esconde o modal: isso é feito pelo @if do template.
 */
@Directive({ selector: '[appModal]', standalone: true })
export class ModalDirective implements AfterViewInit, OnDestroy {
  // Avisa o componente de que o utilizador quer fechar (tecla Escape).
  @Output() dismiss = new EventEmitter<void>();

  // O elemento HTML onde a diretiva foi aplicada.
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  // O document é injetado (em vez de usado diretamente) para facilitar os testes.
  private readonly document = inject(DOCUMENT);
  // Estes dois valores são lidos quando a diretiva é criada, antes de mexermos
  // em qualquer coisa, para os podermos repor no fecho.
  private readonly previousFocus = this.document.activeElement as HTMLElement | null;
  private readonly previousOverflow = this.document.body.style.overflow;
  private focusTimer?: ReturnType<typeof setTimeout>;

  // Executado depois de o conteúdo do modal ser criado.
  ngAfterViewInit(): void {
    // Bloqueia o scroll da página por trás.
    this.document.body.style.overflow = 'hidden';

    // O setTimeout adia o foco um instante, até o ecrã estar atualizado.
    this.focusTimer = setTimeout(() => {
      // Ordem de preferência: o elemento marcado com data-autofocus,
      // o primeiro elemento focável ou o próprio modal.
      const target =
        this.host.querySelector<HTMLElement>('[data-autofocus]') ?? this.focusable()[0] ?? this.host;
      target.focus();
    });
  }

  // Executado quando o modal é removido do ecrã.
  ngOnDestroy(): void {
    // Cancela o foco inicial, caso ainda não tenha acontecido.
    clearTimeout(this.focusTimer);
    // Repõe o scroll como estava.
    this.document.body.style.overflow = this.previousOverflow;
    // Devolve o foco ao elemento anterior, se ainda existir na página.
    if (this.previousFocus?.isConnected) {
      this.previousFocus.focus();
    }
  }

  // Ouve as teclas em todo o documento enquanto o modal existir.
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.dismiss.emit(); // quem decide se fecha é o componente
      return;
    }

    // Das restantes teclas, só interessa o Tab.
    if (event.key !== 'Tab') return;

    const items = this.focusable();
    // Sem elementos focáveis, o foco fica no próprio modal.
    if (items.length === 0) {
      event.preventDefault();
      this.host.focus();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = this.document.activeElement;
    // Verdadeiro se o foco fugiu do modal ou está no contentor.
    const outside = !this.host.contains(active) || active === this.host;

    // "Armadilha de foco": faz o Tab dar a volta dentro do modal.
    if (event.shiftKey && (outside || active === first)) {
      // Shift+Tab no primeiro elemento salta para o último.
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (outside || active === last)) {
      // Tab no último elemento salta para o primeiro.
      event.preventDefault();
      first.focus();
    }
    // Nos outros casos, o browser move o foco normalmente.
  }

  // Lista os elementos focáveis do modal que estão visíveis.
  private focusable(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((el) => el.getClientRects().length > 0);
  }
}