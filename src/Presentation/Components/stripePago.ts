import type { PaymentIntent } from '@stripe/stripe-js';

/**
 * Resultado emitido por StripePaymentForm: un PaymentIntent real o el comprobante
 * generado por el modo simulación cuando no hay pasarela configurada.
 */
export type ResultadoPagoStripe =
  | PaymentIntent
  | {
      id: string;
      status: string;
      amount: number;
      currency: string;
      simulated: true;
    };
