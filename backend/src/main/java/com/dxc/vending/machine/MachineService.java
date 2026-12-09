package com.dxc.vending.machine;

import com.dxc.vending.machine.MachineDtos.CoinAmount;
import com.dxc.vending.machine.MachineDtos.CoinOperationResponse;
import com.dxc.vending.machine.MachineDtos.MachineStateResponse;
import com.dxc.vending.machine.MachineDtos.PurchaseRequest;
import com.dxc.vending.machine.MachineDtos.PurchaseResponse;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.locks.ReentrantLock;

/**
 * In-memory, thread-safe vending engine. Inserted coins remain in escrow until a purchase
 * commits; cancellation therefore refunds the exact denominations originally inserted.
 */
@Service
public class MachineService {
    public static final int MAX_CREDIT_CENTS = 2_000;

    private final ReentrantLock lock = new ReentrantLock();
    private final EnumMap<CoinDenomination, Integer> reserve = new EnumMap<>(CoinDenomination.class);
    private final EnumMap<CoinDenomination, Integer> escrow = new EnumMap<>(CoinDenomination.class);
    private long completedTransactions;

    public MachineService() {
        // A deliberately mixed float allows the machine to demonstrate real bounded change-making.
        reserve.put(CoinDenomination.ONE_CENT, 30);
        reserve.put(CoinDenomination.TWO_CENTS, 30);
        reserve.put(CoinDenomination.FIVE_CENTS, 30);
        reserve.put(CoinDenomination.TEN_CENTS, 30);
        reserve.put(CoinDenomination.TWENTY_CENTS, 30);
        reserve.put(CoinDenomination.FIFTY_CENTS, 20);
        reserve.put(CoinDenomination.ONE_EURO, 20);
        reserve.put(CoinDenomination.TWO_EURO, 10);
        Arrays.stream(CoinDenomination.values()).forEach(coin -> escrow.put(coin, 0));
    }

    public MachineStateResponse getState() {
        lock.lock();
        try { return snapshot(); }
        finally { lock.unlock(); }
    }

    public CoinOperationResponse insertCoin(int coinCents) {
        lock.lock();
        try {
            CoinDenomination coin = CoinDenomination.fromCents(coinCents)
                    .orElseThrow(() -> new IllegalArgumentException("Unsupported coin. Accepted values are 1, 2, 5, 10, 20, 50, 100 and 200 cents."));
            if (balanceCents() + coin.cents() > MAX_CREDIT_CENTS) {
                throw new MachineConflictException("The maximum session credit is €20.00. Return the inserted coins or make a purchase first.");
            }
            escrow.merge(coin, 1, Integer::sum);
            return new CoinOperationResponse("Accepted " + coin.label() + ".", toCoinAmounts(singleCoin(coin)), snapshot());
        } finally {
            lock.unlock();
        }
    }

    public PurchaseResponse purchase(PurchaseRequest request) {
        lock.lock();
        try {
            int paid = balanceCents();
            int price = request.priceCents();
            if (price <= 0) throw new IllegalArgumentException("Product price must be greater than zero.");
            if (paid < price) {
                throw new MachineConflictException("Insufficient credit. Insert " + (price - paid) + " more cents to continue.");
            }

            int changeDue = paid - price;
            EnumMap<CoinDenomination, Integer> available = combinedCoins();
            EnumMap<CoinDenomination, Integer> change = calculateExactChange(changeDue, available);
            if (change == null) {
                throw new MachineConflictException("Exact change is currently unavailable. Your inserted coins are still in escrow; reset to get them back.");
            }

            // Commit only after exact change has been found. Failed purchases never mutate balances.
            for (CoinDenomination coin : CoinDenomination.values()) {
                reserve.put(coin, available.get(coin) - change.get(coin));
                escrow.put(coin, 0);
            }
            completedTransactions++;
            MachineStateResponse state = snapshot();
            return new PurchaseResponse(
                    UUID.randomUUID().toString(), request.productId(), request.productName(), price,
                    paid, changeDue, toCoinAmounts(change), Instant.now(), state
            );
        } finally {
            lock.unlock();
        }
    }

    public CoinOperationResponse reset() {
        lock.lock();
        try {
            EnumMap<CoinDenomination, Integer> refund = copy(escrow);
            escrow.replaceAll((coin, count) -> 0);
            return new CoinOperationResponse("Session cancelled. Your inserted coins have been returned.", toCoinAmounts(refund), snapshot());
        } finally {
            lock.unlock();
        }
    }

    private int balanceCents() {
        return escrow.entrySet().stream().mapToInt(entry -> entry.getKey().cents() * entry.getValue()).sum();
    }

    private EnumMap<CoinDenomination, Integer> combinedCoins() {
        EnumMap<CoinDenomination, Integer> combined = copy(reserve);
        escrow.forEach((coin, count) -> combined.merge(coin, count, Integer::sum));
        return combined;
    }

    /** Bounded dynamic programming: returns a minimum-coin exact solution, or null if impossible. */
    private EnumMap<CoinDenomination, Integer> calculateExactChange(int amount, Map<CoinDenomination, Integer> available) {
        EnumMap<CoinDenomination, Integer> result = emptyCoinMap();
        if (amount == 0) return result;

        List<CoinDenomination> coins = CoinDenomination.descending();
        int n = coins.size();
        int infinity = Integer.MAX_VALUE / 4;
        int[][] best = new int[n + 1][amount + 1];
        int[][] selected = new int[n + 1][amount + 1];
        for (int[] row : best) Arrays.fill(row, infinity);
        best[0][0] = 0;

        for (int i = 1; i <= n; i++) {
            CoinDenomination coin = coins.get(i - 1);
            int value = coin.cents();
            int limit = available.getOrDefault(coin, 0);
            for (int sum = 0; sum <= amount; sum++) {
                if (best[i - 1][sum] == infinity) continue;
                int maxUse = Math.min(limit, (amount - sum) / value);
                for (int count = 0; count <= maxUse; count++) {
                    int newSum = sum + count * value;
                    int candidate = best[i - 1][sum] + count;
                    if (candidate < best[i][newSum]) {
                        best[i][newSum] = candidate;
                        selected[i][newSum] = count;
                    }
                }
            }
        }

        if (best[n][amount] == infinity) return null;
        int remaining = amount;
        for (int i = n; i >= 1; i--) {
            CoinDenomination coin = coins.get(i - 1);
            int count = selected[i][remaining];
            result.put(coin, count);
            remaining -= count * coin.cents();
        }
        return result;
    }

    private MachineStateResponse snapshot() {
        int reserveValue = reserve.entrySet().stream().mapToInt(entry -> entry.getKey().cents() * entry.getValue()).sum();
        return new MachineStateResponse(
                balanceCents(), MAX_CREDIT_CENTS, reserveValue,
                Arrays.stream(CoinDenomination.values()).map(CoinDenomination::cents).toList(),
                toCoinAmounts(escrow), toCoinAmounts(reserve), completedTransactions
        );
    }

    private static EnumMap<CoinDenomination, Integer> emptyCoinMap() {
        EnumMap<CoinDenomination, Integer> map = new EnumMap<>(CoinDenomination.class);
        Arrays.stream(CoinDenomination.values()).forEach(coin -> map.put(coin, 0));
        return map;
    }

    private static EnumMap<CoinDenomination, Integer> singleCoin(CoinDenomination coin) {
        EnumMap<CoinDenomination, Integer> map = emptyCoinMap();
        map.put(coin, 1);
        return map;
    }

    private static EnumMap<CoinDenomination, Integer> copy(Map<CoinDenomination, Integer> source) {
        EnumMap<CoinDenomination, Integer> copy = emptyCoinMap();
        source.forEach(copy::put);
        return copy;
    }

    private static List<CoinAmount> toCoinAmounts(Map<CoinDenomination, Integer> counts) {
        List<CoinAmount> result = new ArrayList<>();
        CoinDenomination.descending().forEach(coin -> {
            int count = counts.getOrDefault(coin, 0);
            if (count > 0) result.add(new CoinAmount(coin.cents(), coin.label(), count));
        });
        return List.copyOf(result);
    }
}
