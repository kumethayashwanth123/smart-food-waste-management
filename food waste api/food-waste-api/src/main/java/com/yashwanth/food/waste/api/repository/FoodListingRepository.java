
package com.yashwanth.food.waste.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.yashwanth.food.waste.api.entity.FoodListing;

public interface FoodListingRepository
        extends JpaRepository<FoodListing, Long> {

    // Lock the food record while processing a claim
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM FoodListing f WHERE f.id = :id")
    Optional<FoodListing> findByIdForUpdate(@Param("id") Long id);

}
