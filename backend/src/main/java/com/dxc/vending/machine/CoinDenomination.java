package com.dxc.vending.machine;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** The complete allow-list of coins accepted by this machine. Values are stored as integer cents. */
public enum CoinDenomination {
    ONE_CENT(1, "1 cent"),
    TWO_CENTS(2, "2 cents"),
    FIVE_CENTS(5, "5 cents"),
    TEN_CENTS(10, "10 cents"),
    TWENTY_CENTS(20, "20 cents"),
    FIFTY_CENTS(50, "50 cents"),
    ONE_EURO(100, "€1"),
    TWO_EURO(200, "€2");

    private final int cents;
    private final String label;

    CoinDenomination(int cents, String label) {
        this.cents = cents;
        this.label = label;
    }

    public int cents() { return cents; }
    public String label() { return label; }

    public static Optional<CoinDenomination> fromCents(int cents) {
        return Arrays.stream(values()).filter(coin -> coin.cents == cents).findFirst();
    }

    public static List<CoinDenomination> descending() {
        return Arrays.stream(values()).sorted(Comparator.comparingInt(CoinDenomination::cents).reversed()).toList();
    }
}
