package com.beetector.api.services;

import com.beetector.api.dtos.request.CreateAddressRequest;
import com.beetector.api.dtos.response.AddressResponse;
import com.beetector.api.exceptions.AddressNotFoundException;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.Addresses;
import com.beetector.api.models.AddressType;
import com.beetector.api.repositories.AddressRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;

/** Provides user-scoped address queries. */
@Service
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public AddressService(AddressRepository addressRepository, UserRepository userRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    /**
     * Returns the addresses of a user filtered by type.
     * @param userId identifier of the user
     * @param type address type (shipping or billing)
     * @return address responses
     * @throws UserNotFoundException if the user does not exist
     */
    public List<AddressResponse> getAddresses(Integer userId, AddressType type) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        return addressRepository
            .findByUserIdAndTypeOrderByAddressIdDesc(userId, type, Pageable.unpaged())
            .stream()
            .map(AddressResponse::fromEntity)
            .toList();
    }

    /**
     * Creates an address for a user.
     * @param userId identifier of the user
     * @param request address data
     * @return the created address response
     * @throws UserNotFoundException if the user does not exist
     */
    public AddressResponse createAddress(Integer userId, CreateAddressRequest request) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        Addresses address = new Addresses();
        address.setUserId(userId);
        address.setAddressLabel(request.addressLabel());
        address.setRecipientName(request.recipientName());
        address.setAddressLine1(request.addressLine1());
        address.setPostalCode(request.postalCode());
        address.setCity(request.city());
        address.setCountry(request.country());
        address.setPhone(request.phone());
        address.setDefault(request.isDefault());
        address.setType(request.type());

        return AddressResponse.fromEntity(addressRepository.save(address));
    }

    /**
     * Deletes an address of a user, ensuring ownership.
     * @param userId identifier of the user
     * @param addressId identifier of the address
     * @throws UserNotFoundException if the user does not exist
     * @throws AddressNotFoundException if the address does not exist or does not belong to the user
     */
    public void deleteAddress(Integer userId, Integer addressId) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        Addresses address = addressRepository.findById(addressId)
            .orElseThrow(() -> new AddressNotFoundException(String.valueOf(addressId)));

        if (!address.getUserId().equals(userId)) {
            throw new AddressNotFoundException(String.valueOf(addressId));
        }

        addressRepository.delete(address);
    }
}
