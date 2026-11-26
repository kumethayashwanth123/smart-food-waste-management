package com.yashwanth.food.waste.api.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.yashwanth.food.waste.api.dto.FoodClaimRequest;
import com.yashwanth.food.waste.api.entity.FoodClaim;
import com.yashwanth.food.waste.api.entity.FoodListing;
import com.yashwanth.food.waste.api.repository.FoodClaimRepository;
import com.yashwanth.food.waste.api.repository.FoodListingRepository;

@Service
public class FoodClaimService {

    private final FoodListingRepository foodListingRepository;
    private final FoodClaimRepository foodClaimRepository;

    public FoodClaimService(
            FoodListingRepository foodListingRepository,
            FoodClaimRepository foodClaimRepository) {

        this.foodListingRepository = foodListingRepository;
        this.foodClaimRepository = foodClaimRepository;
    }

    @Transactional
    public FoodClaim claimFood(Long foodId, FoodClaimRequest request) {

        if (request == null) {
            throw new RuntimeException("Claim details are required.");
        }

        if (request.getRecipientName() == null ||
                request.getRecipientName().trim().isEmpty()) {
            throw new RuntimeException("Recipient name is required.");
        }

        if (request.getPhoneNumber() == null ||
                !request.getPhoneNumber().matches("[0-9]{10}")) {
            throw new RuntimeException("Enter a valid 10-digit phone number.");
        }

        if (request.getQuantity() <= 0) {
            throw new RuntimeException("Quantity must be greater than zero.");
        }

        // Lock the food record to prevent simultaneous over-claiming.
        FoodListing food = foodListingRepository.findByIdForUpdate(foodId)
                .orElseThrow(() ->
                        new RuntimeException("Food listing not found."));

        // Check expiry.
        if (food.getExpiryTime() == null ||
                food.getExpiryTime().trim().isEmpty()) {
            throw new RuntimeException("Food expiry time is missing.");
        }

        LocalDateTime expiryTime;

        try {
            expiryTime = LocalDateTime.parse(food.getExpiryTime());
        } catch (Exception e) {
            throw new RuntimeException("Invalid food expiry time.");
        }

        if (!expiryTime.isAfter(LocalDateTime.now())) {
            throw new RuntimeException("This food listing has expired.");
        }

        // Check status.
        if (!"AVAILABLE".equalsIgnoreCase(food.getStatus())) {
            throw new RuntimeException("This food is not available.");
        }

        // Use original quantity for older records with NULL availableQuantity.
        Integer available = food.getAvailableQuantity();

        if (available == null) {
            available = food.getQuantity();
            food.setAvailableQuantity(available);
        }

        if (available <= 0) {
            throw new RuntimeException("No portions are available.");
        }

        if (request.getQuantity() > available) {
            throw new RuntimeException(
                    "Only " + available + " portions are available.");
        }

        // Decrease only the available quantity.
        int remaining = available - request.getQuantity();

        food.setAvailableQuantity(remaining);

        if (remaining == 0) {
            food.setStatus("CLAIMED");
        } else {
            food.setStatus("AVAILABLE");
        }

        foodListingRepository.save(food);

        // Save claim history.
        FoodClaim claim = new FoodClaim();

        claim.setFoodListing(food);
        claim.setRecipientName(request.getRecipientName().trim());
        claim.setPhoneNumber(request.getPhoneNumber());
        claim.setQuantity(request.getQuantity());
        claim.setClaimedAt(LocalDateTime.now());

        return foodClaimRepository.save(claim);
    }
}