
package com.yashwanth.food.waste.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.yashwanth.food.waste.api.entity.FoodClaim;

public interface FoodClaimRepository
        extends JpaRepository<FoodClaim, Long> {

    // Get all claims for one food listing
    List<FoodClaim> findByFoodListingId(Long foodListingId);

}
