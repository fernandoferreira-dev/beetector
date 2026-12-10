package com.beetector.api.dtos.response;

import com.beetector.api.models.Payments;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Order details returned by the order history endpoint.
 * @param orderId payment/order identifier
 * @param amount total paid
 * @param paidAt payment time
 * @param orderStatus current order status
 * @param shippingAddressId shipping address, null if it was deleted
 * @param trackingCode shipment tracking code, if any
 * @param invoiceUrl invoice link, if any
 */
public record OrderResponse(
    int orderId,
    BigDecimal amount,
    Instant paidAt,
    String orderStatus,
    Integer shippingAddressId,
    String trackingCode,
    String invoiceUrl
) {
    /**
     * Maps a payment entity to an order response.
     * @param payment persisted payment entity
     * @return public order fields
     */
    public static OrderResponse fromEntity(Payments payment) {
        return new OrderResponse(
            payment.getPaymentId(),
            payment.getAmount(),
            payment.getPaidAt(),
            payment.getOrderStatus(),
            payment.getShippingAddressId(),
            payment.getTrackingCode(),
            payment.getInvoiceUrl()
        );
    }
}
