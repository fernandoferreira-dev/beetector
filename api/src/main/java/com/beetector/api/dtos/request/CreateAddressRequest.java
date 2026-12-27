package com.beetector.api.dtos.request;

import com.beetector.api.models.AddressType;

/** Request to create an address for a user. */
public record CreateAddressRequest(
    String addressLabel,
    String recipientName,
    String addressLine1,
    String postalCode,
    String city,
    String country,
    String phone,
    boolean isDefault,
    AddressType type
) {}
