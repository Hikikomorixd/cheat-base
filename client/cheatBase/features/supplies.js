import { cheatBase } from '..';
import { find } from '../../shared/utils';

class Supplies {
    _activateViaSuppliesActions = (supplyName) => {
        // Try using SuppliesActions directly (test-stand build)
        try {
            const SA = window.SuppliesActions;
            if (!SA || !SA.prototype) return null;
            const methods = Object.getOwnPropertyNames(SA.prototype).filter(m => m !== 'constructor');
            // Look for activate/use methods
            const activate = methods.find(m => /activate|use|trigger|apply/i.test(m));
            if (activate) {
                const fn = SA.prototype[activate];
                // Try calling with the supply name
                return fn.call(SA, supplyName);
            }
            // Try all methods to see which one works
            for (const m of methods) {
                try {
                    const fn = SA.prototype[m];
                    if (fn.length <= 2) {
                        const result = fn.call(SA, supplyName);
                        if (result !== undefined) return result;
                    }
                } catch (e) {}
            }
        } catch (e) {}
        return null;
    };

    _activateViaStoreDispatch = (supplyName) => {
        // Try dispatching a supply action through the store
        try {
            const store = cheatBase.gameClasses?.store;
            if (!store || !store.dispatchFunction) return null;
            // Common supply action class names in Tanki Online
            const candidates = [
                'ActivateSupply', 'UseSupply', 'TriggerSupply',
                'ApplySupply', 'PressSupply'
            ];
            for (const name of candidates) {
                if (typeof window[name] === 'function') {
                    const action = new window[name](supplyName);
                    store.dispatchFunction(action);
                    return 'dispatched:' + name;
                }
            }
        } catch (e) {}
        return null;
    };

    activateSupplyByName = (supply) => {
        // 1) Try the standard hooked approach (production build)
        const supplies = cheatBase.battleClasses?.supplies;
        if (supplies && supplies[supply]) {
            return supplies[supply]();
        }

        // 2) Try SuppliesActions (test-stand)
        const r2 = this._activateViaSuppliesActions(supply);
        if (r2 !== null) return r2;

        // 3) Try store dispatch
        const r3 = this._activateViaStoreDispatch(supply);
        if (r3 !== null) return r3;

        return undefined;
    };

    getSupplies = () => {
        // 1) standard
        const supplies = cheatBase.battleClasses?.supplies;
        if (supplies && Object.keys(supplies).length > 0) return supplies;

        // 2) discover from SuppliesActions
        try {
            const SA = window.SuppliesActions;
            if (SA && SA.prototype) {
                const methods = Object.getOwnPropertyNames(SA.prototype).filter(m => m !== 'constructor');
                const result = {};
                for (const m of methods) {
                    result[m] = SA.prototype[m];
                }
                return result;
            }
        } catch (e) {}

        // 3) discover from window supply-related classes
        try {
            const known = ['FIRST_AID', 'AMMO', 'REPAIR', 'Bazooka', 'SPECIAL'];
            const result = {};
            for (const s of known) {
                result[s] = () => this.activateSupplyByName(s);
            }
            return result;
        } catch (e) {}

        return null;
    };
}

export const supplies = new Supplies();
