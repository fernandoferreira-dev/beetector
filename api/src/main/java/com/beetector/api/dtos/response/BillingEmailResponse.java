package com.beetector.api.dtos.response;

import com.beetector.api.models.BillingEmails;

/**
 * One billing e-mail of a user.
 * @param id e-mail identifier
 * @param billingEmail address used for billing
 */
public record BillingEmailResponse(int id, String billingEmail) {
    public static BillingEmailResponse fromEntity(BillingEmails email) {
        return new BillingEmailResponse(email.getEmailId(), email.getEmail());
    }
}
