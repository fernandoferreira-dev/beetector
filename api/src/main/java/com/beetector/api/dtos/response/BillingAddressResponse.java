package com.beetector.api.dtos.response;

import com.beetector.api.models.Addresses;

/**
 * One billing address of a user, together with the user's billing e-mail.
 * @param addressId address identifier
 * @param addressLabel label of the address (ex.: 'Casa', 'Apiario')
 * @param recipientName recipient name
 * @param addressLine1 first line of the address
 * @param postalCode postal code
 * @param city city
 * @param country ISO country code
 * @param phone phone number, if any
 * @param isDefault whether this is the user's default address
 * @param billingEmail e-mail used for billing (user's billing e-mail or account e-mail)
 */
public record BillingAddressResponse(
    int addressId,
    String addressLabel,
    String recipientName,
    String addressLine1,
    String postalCode,
    String city,
    String country,
    String phone,
    boolean isDefault,
    String billingEmail
) {
    /**
     * Maps an address entity to a billing address response.
     * @param address persisted address entity
     * @param billingEmail billing e-mail of the address owner
     * @return public billing address fields
     */
    public static BillingAddressResponse fromEntity(Addresses address, String billingEmail) {
        return new BillingAddressResponse(
            address.getAddressId(),
            address.getAddressLabel(),
            address.getRecipientName(),
            address.getAddressLine1(),
            address.getPostalCode(),
            address.getCity(),
            address.getCountry(),
            address.getPhone(),
            address.isDefault(),
            billingEmail
        );
    }
}
