package com.beetector.api.services;

import com.beetector.api.dtos.response.OrderResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.repositories.PaymentRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

/** Provides user-scoped order history queries. */
@Service
public class OrderService {

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    public OrderService(PaymentRepository paymentRepository, UserRepository userRepository) {
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
    }

    /**
     * Returns one page of a user's orders, newest first.
     * @param userId identifier of the user
     * @param pageable requested page and size
     * @return order responses ordered by payment date descending
     * @throws UserNotFoundException if the user does not exist
     */
    public Page<OrderResponse> getUserOrders(Integer userId, Pageable pageable) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        return paymentRepository.findByUserIdOrderByPaidAtDesc(userId, pageable)
            .map(OrderResponse::fromEntity);
    }
}
