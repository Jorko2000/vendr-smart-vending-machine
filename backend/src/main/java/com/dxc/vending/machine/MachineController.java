package com.dxc.vending.machine;

import com.dxc.vending.machine.MachineDtos.CoinOperationResponse;
import com.dxc.vending.machine.MachineDtos.InsertCoinRequest;
import com.dxc.vending.machine.MachineDtos.MachineStateResponse;
import com.dxc.vending.machine.MachineDtos.PurchaseRequest;
import com.dxc.vending.machine.MachineDtos.PurchaseResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/machine")
public class MachineController {
    private final MachineService machineService;

    public MachineController(MachineService machineService) { this.machineService = machineService; }

    @GetMapping("/state")
    public MachineStateResponse state() { return machineService.getState(); }

    @PostMapping("/coins")
    public CoinOperationResponse insertCoin(@Valid @RequestBody InsertCoinRequest request) {
        return machineService.insertCoin(request.coinCents());
    }

    @PostMapping("/purchase")
    public PurchaseResponse purchase(@Valid @RequestBody PurchaseRequest request) {
        return machineService.purchase(request);
    }

    @PostMapping("/reset")
    public CoinOperationResponse reset() { return machineService.reset(); }
}
