
package com.yashwanth.food.waste.api.controller;

import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.yashwanth.food.waste.api.dto.FoodClaimRequest;
import com.yashwanth.food.waste.api.entity.FoodClaim;
import com.yashwanth.food.waste.api.entity.FoodListing;
import com.yashwanth.food.waste.api.repository.FoodListingRepository;
import com.yashwanth.food.waste.api.service.FoodClaimService;

@CrossOrigin(origins = {
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175"
})
@RestController
@RequestMapping("/api/food")
public class FoodListingController {

    private final FoodListingRepository repository;
    private final FoodClaimService foodClaimService;

    public FoodListingController(
            FoodListingRepository repository,
            FoodClaimService foodClaimService) {

        this.repository = repository;
        this.foodClaimService = foodClaimService;
    }

    // Check whether food is expired
    private boolean isExpired(FoodListing food) {

        if (food.getExpiryTime() == null
                || food.getExpiryTime().isBlank()) {
            return true;
        }

        try {
            LocalDateTime expiry =
                    LocalDateTime.parse(food.getExpiryTime());

            return !expiry.isAfter(LocalDateTime.now());

        } catch (DateTimeParseException e) {
            return true;
        }
    }

    // Add new food
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FoodListing addFood(@RequestBody FoodListing food) {

        food.setId(null);

        if (food.getExpiryTime() == null
                || food.getExpiryTime().isBlank()
                || isExpired(food)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expiry time must be a valid future date and time");
        }

        if (food.getQuantity() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Food quantity must be greater than zero");
        }

        food.setAvailableQuantity(food.getQuantity());
        food.setStatus("AVAILABLE");

        return repository.save(food);
    }

    // Get food that has not expired
    @GetMapping
    public List<FoodListing> getAllFood() {

        return repository.findAll()
                .stream()
                .filter(food -> !isExpired(food))
                .toList();
    }

    // Get food by status
    @GetMapping("/status/{status}")
    public List<FoodListing> getFoodByStatus(
            @PathVariable String status) {

        return repository.findAll()
                .stream()
                .filter(food -> !isExpired(food))
                .filter(food -> food.getStatus() != null
                        && food.getStatus().equalsIgnoreCase(status))
                .toList();
    }

    // Get food by ID
    @GetMapping("/{id}")
    public FoodListing getFoodById(@PathVariable Long id) {

        FoodListing food = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Food listing not found"));

        if (isExpired(food)) {

            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "This food listing has expired");
        }

        return food;
    }

    // Get food by donor name
    @GetMapping("/restaurant/{restaurantName}")
    public List<FoodListing> getFoodByRestaurant(
            @PathVariable String restaurantName) {

        return repository.findAll()
                .stream()
                .filter(food -> !isExpired(food))
                .filter(food -> food.getDonorName() != null
                        && food.getDonorName()
                                .equalsIgnoreCase(restaurantName))
                .toList();
    }

    // Get food by location
    @GetMapping("/location/{location}")
    public List<FoodListing> getFoodByLocation(
            @PathVariable String location) {

        return repository.findAll()
                .stream()
                .filter(food -> !isExpired(food))
                .filter(food -> food.getLocation() != null
                        && food.getLocation()
                                .toLowerCase()
                                .contains(location.toLowerCase()))
                .toList();
    }

    // Get food expiring within the next two hours
    @GetMapping("/expiring-soon")
    public List<FoodListing> getExpiringSoon() {

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime nextTwoHours = now.plusHours(2);

        return repository.findAll()
                .stream()
                .filter(food -> food.getExpiryTime() != null
                        && !food.getExpiryTime().isBlank())
                .filter(food -> {
                    try {
                        LocalDateTime expiry =
                                LocalDateTime.parse(food.getExpiryTime());

                        return expiry.isAfter(now)
                                && !expiry.isAfter(nextTwoHours);

                    } catch (DateTimeParseException e) {
                        return false;
                    }
                })
                .filter(food -> "AVAILABLE".equalsIgnoreCase(food.getStatus()))
                .toList();
    }

    // Update food status
    @PutMapping("/{id}/status")
    public FoodListing updateFoodStatus(
            @PathVariable("id") Long id,
            @RequestBody Map<String, String> request) {

        FoodListing food = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Food listing not found"));

        if (isExpired(food)) {

            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Expired food cannot be updated");
        }

        String newStatus = request.get("status");

        if (newStatus == null || newStatus.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status is required");
        }

        newStatus = newStatus.trim().toUpperCase();

        if ("CLAIMED".equals(newStatus)) {

            food.setAvailableQuantity(0);
            food.setStatus("CLAIMED");

        } else if ("AVAILABLE".equals(newStatus)) {

            // Do not make fully claimed food available again
            if (food.getAvailableQuantity() != null
                    && food.getAvailableQuantity() == 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No available food quantity remaining");
            }

            food.setStatus("AVAILABLE");

        } else {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid food status");
        }

        return repository.save(food);
    }

    // Update food details
    @PutMapping("/{id}")
    public FoodListing updateFood(
            @PathVariable Long id,
            @RequestBody FoodListing updatedFood) {

        FoodListing food = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Food listing not found"));

        if (isExpired(food)) {

            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "Expired food cannot be updated");
        }

        if (updatedFood.getExpiryTime() == null
                || updatedFood.getExpiryTime().isBlank()
                || isExpired(updatedFood)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expiry time must be a valid future date and time");
        }

        if (updatedFood.getQuantity() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Food quantity must be greater than zero");
        }

        int oldAvailable = food.getAvailableQuantity() == null
                ? food.getQuantity()
                : food.getAvailableQuantity();

        int alreadyClaimed = food.getQuantity() - oldAvailable;

        if (updatedFood.getQuantity() < alreadyClaimed) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New quantity cannot be less than already claimed quantity");
        }

        food.setDonorName(updatedFood.getDonorName());
        food.setDonorType(updatedFood.getDonorType());
        food.setPhoneNumber(updatedFood.getPhoneNumber());
        food.setFoodName(updatedFood.getFoodName());
        food.setQuantity(updatedFood.getQuantity());

        food.setAvailableQuantity(
                updatedFood.getQuantity() - alreadyClaimed);

        food.setLocation(updatedFood.getLocation());
        food.setLatitude(updatedFood.getLatitude());
        food.setLongitude(updatedFood.getLongitude());
        food.setExpiryTime(updatedFood.getExpiryTime());

        if (food.getAvailableQuantity() == 0) {
            food.setStatus("CLAIMED");
        } else {
            food.setStatus("AVAILABLE");
        }

        return repository.save(food);
    }

    // Claim a specific quantity of food
    @PostMapping("/{id}/claim")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> claimFood(
            @PathVariable Long id,
            @RequestBody FoodClaimRequest request) {

        try {
            FoodClaim claim =
                    foodClaimService.claimFood(id, request);

            FoodListing food = claim.getFoodListing();

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("message", "Food claimed successfully");
            response.put("claimId", claim.getId());
            response.put("foodListingId", food.getId());
            response.put("foodName", food.getFoodName());
            response.put("recipientName", claim.getRecipientName());
            response.put("quantityClaimed", claim.getQuantity());
            response.put("remainingQuantity", food.getAvailableQuantity());
            response.put("status", food.getStatus());
            response.put("claimedAt", claim.getClaimedAt());

            return response;

        } catch (RuntimeException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    e.getMessage());
        }
    }

    // Delete food
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFood(@PathVariable Long id) {

        if (!repository.existsById(id)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Food listing not found");
        }

        repository.deleteById(id);
    }
}
