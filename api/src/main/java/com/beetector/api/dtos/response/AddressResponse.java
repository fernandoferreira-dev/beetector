package com.beetector.api.dtos.response;

import com.beetector.api.models.AddressType;
import com.beetector.api.models.Addresses;

/** One address of a user. */
public record AddressResponse(
    int addressId,
    String addressLabel,
    String recipientName,
    String addressLine1,
    String postalCode,
    String city,
    String country,
    String phone,
    boolean isDefault,
    AddressType type
) {
    public static AddressResponse fromEntity(Addresses address) {
        return new AddressResponse(
            address.getAddressId(),
            address.getAddressLabel(),
            address.getRecipientName(),
            address.getAddressLine1(),
            address.getPostalCode(),
            address.getCity(),
            address.getCountry(),
            address.getPhone(),
            address.isDefault(),
            address.getType()
        );
    }
}
