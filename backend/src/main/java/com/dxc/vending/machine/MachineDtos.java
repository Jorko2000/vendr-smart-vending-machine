package com.dxc.vending.machine;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public final class MachineDtos {
    private MachineDtos() { }

    public record InsertCoinRequest(@NotNull @Min(1) Integer coinCents) { }

    public record PurchaseRequest(
            @NotBlank String productId,
            @NotBlank String productName,
            @NotNull @Min(1) Integer priceCents
    ) { }

    public record CoinAmount(int coinCents, String label, int count) { }

    public record MachineStateResponse(
            int balanceCents,
            int maxCreditCents,
            int reserveValueCents,
            List<Integer> acceptedCoinCents,
            List<CoinAmount> escrowCoins,
            List<CoinAmount> reserveCoins,
            long completedTransactions
    ) { }

    public record CoinOperationResponse(String message, List<CoinAmount> coins, MachineStateResponse machine) { }

    public record PurchaseResponse(
            String transactionId,
            String productId,
            String productName,
            int priceCents,
            int paidCents,
            int changeCents,
            List<CoinAmount> dispensedChange,
            Instant purchasedAt,
            MachineStateResponse machine
    ) { }
}
