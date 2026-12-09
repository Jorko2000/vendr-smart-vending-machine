package com.dxc.vending.machine;

import com.dxc.vending.machine.MachineDtos.PurchaseRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class MachineServiceTest {
    private MachineService machine;

    @BeforeEach
    void setUp() { machine = new MachineService(); }

    @Test
    void acceptsOnlyConfiguredCoinDenominations() {
        assertThrows(IllegalArgumentException.class, () -> machine.insertCoin(3));
        assertEquals(0, machine.getState().balanceCents());
    }

    @Test
    void resetReturnsTheExactCoinsInserted() {
        machine.insertCoin(100);
        machine.insertCoin(50);

        var refund = machine.reset();

        assertEquals(150, refund.coins().stream().mapToInt(c -> c.coinCents() * c.count()).sum());
        assertEquals(0, refund.machine().balanceCents());
        assertEquals(0, refund.machine().escrowCoins().size());
    }

    @Test
    void purchaseReturnsExactChangeAndClearsEscrow() {
        machine.insertCoin(200);

        var receipt = machine.purchase(new PurchaseRequest("coffee-01", "Flat White", 125));

        assertEquals(75, receipt.changeCents());
        assertEquals(200, receipt.paidCents());
        assertEquals(75, receipt.dispensedChange().stream().mapToInt(c -> c.coinCents() * c.count()).sum());
        assertEquals(0, receipt.machine().balanceCents());
        assertEquals(1, receipt.machine().completedTransactions());
    }

    @Test
    void insufficientCreditDoesNotConsumeEscrow() {
        machine.insertCoin(50);
        assertThrows(MachineConflictException.class,
                () -> machine.purchase(new PurchaseRequest("tea-01", "Tea", 100)));
        assertEquals(50, machine.getState().balanceCents());
    }

    @Test
    void rejectsCreditsAboveSessionLimit() {
        for (int i = 0; i < 10; i++) machine.insertCoin(200);
        assertThrows(MachineConflictException.class, () -> machine.insertCoin(1));
        assertEquals(2_000, machine.getState().balanceCents());
    }
}
