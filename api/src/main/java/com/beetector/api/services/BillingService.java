package com.beetector.api.services;

import com.beetector.api.dtos.response.BillingAddressResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.Addresses;
import com.beetector.api.models.Users;
import com.beetector.api.repositories.AddressRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/** Provides user-scoped billing address and e-mail queries. */
@Service
public class BillingService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public BillingService(AddressRepository addressRepository, UserRepository userRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    /**
     * Returns one page of a user's billing addresses, newest first, each tagged with the user's
     * billing e-mail (falls back to the account e-mail when no billing e-mail is set).
     * @param userId identifier of the user
     * @param pageable requested page and size
     * @return billing address responses ordered by address identifier descending
     * @throws UserNotFoundException if the user does not exist
     */
    public Page<BillingAddressResponse> getUserBillings(Integer userId, Pageable pageable) {
        Users user = userRepository.findById(userId)
            .orElseThrow(() -> new UserNotFoundException(String.valueOf(userId)));

        String billingEmail = resolveBillingEmail(user);

        return addressRepository.findByUserIdOrderByAddressIdDesc(userId, pageable)
            .map(address -> BillingAddressResponse.fromEntity(address, billingEmail));
    }

    private String resolveBillingEmail(Users user) {
        String billingEmail = user.getBillingEmail();
        if (StringUtils.hasText(billingEmail)) {
            return billingEmail;
        }
        return user.getUserEmail();
    }
}
