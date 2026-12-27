package com.beetector.api.services;

import com.beetector.api.dtos.response.BillingEmailResponse;
import com.beetector.api.exceptions.BillingEmailNotFoundException;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.BillingEmails;
import com.beetector.api.repositories.BillingEmailRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

/** Provides user-scoped billing e-mail queries. */
@Service
public class BillingService {

    private final BillingEmailRepository billingEmailRepository;
    private final UserRepository userRepository;

    public BillingService(BillingEmailRepository billingEmailRepository, UserRepository userRepository) {
        this.billingEmailRepository = billingEmailRepository;
        this.userRepository = userRepository;
    }

    /**
     * Returns one page of a user's billing e-mails, newest first.
     * @param userId identifier of the user
     * @param pageable requested page and size
     * @return billing e-mail responses
     * @throws UserNotFoundException if the user does not exist
     */
    public Page<BillingEmailResponse> getUserBillings(Integer userId, Pageable pageable) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        return billingEmailRepository
            .findByUserIdOrderByEmailIdDesc(userId, pageable)
            .map(BillingEmailResponse::fromEntity);
    }

    /**
     * Creates a billing e-mail for a user.
     * @param userId identifier of the user
     * @param email billing e-mail address
     * @return the created billing e-mail response
     * @throws UserNotFoundException if the user does not exist
     */
    public BillingEmailResponse createBillingEmail(Integer userId, String email) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        BillingEmails billingEmail = new BillingEmails(null, userId, email);
        return BillingEmailResponse.fromEntity(billingEmailRepository.save(billingEmail));
    }

    /**
     * Deletes a billing e-mail of a user, ensuring ownership.
     * @param userId identifier of the user
     * @param emailId identifier of the billing e-mail
     * @throws UserNotFoundException if the user does not exist
     * @throws BillingEmailNotFoundException if the billing e-mail does not exist or does not belong to the user
     */
    public void deleteBillingEmail(Integer userId, Integer emailId) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        BillingEmails email = billingEmailRepository.findById(emailId)
            .orElseThrow(() -> new BillingEmailNotFoundException(String.valueOf(emailId)));

        if (!email.getUserId().equals(userId)) {
            throw new BillingEmailNotFoundException(String.valueOf(emailId));
        }

        billingEmailRepository.delete(email);
    }
}
