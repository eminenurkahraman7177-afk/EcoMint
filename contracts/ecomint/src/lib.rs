#![no_std]
#![allow(deprecated)]
//! EcoMint Soroban contract.
//!
//! Captures the on-chain logic for the EcoMint campus payments platform:
//!   * Treasury rewards students for recycling actions in a configurable token
//!     (the Stellar Asset Contract for native XLM on testnet/mainnet, or any
//!     other token contract).
//!   * Students pay merchants for canteen items via the same token; every
//!     purchase is recorded on-chain alongside per-user / per-merchant stats.
//!   * Admin can change treasury, pause the contract, and rotate ownership.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env,
    String,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    InvalidAmount = 4,
    Paused = 6,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Treasury,
    Token,
    Paused,
    UserStats(Address),
    MerchantStats(Address),
    TotalRewarded,
    TotalPurchased,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct UserStats {
    pub recycled_count: u32,
    pub total_earned: i128,
    pub purchase_count: u32,
    pub total_spent: i128,
}

impl UserStats {
    fn empty() -> Self {
        Self {
            recycled_count: 0,
            total_earned: 0,
            purchase_count: 0,
            total_spent: 0,
        }
    }
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MerchantStats {
    pub purchase_count: u32,
    pub total_received: i128,
}

impl MerchantStats {
    fn empty() -> Self {
        Self {
            purchase_count: 0,
            total_received: 0,
        }
    }
}

const TTL_THRESHOLD: u32 = 100;
const TTL_BUMP: u32 = 518_400; // ~30 days at 5s ledgers

#[contract]
pub struct EcoMintContract;

#[contractimpl]
impl EcoMintContract {
    /// One-time setup. `admin` configures the contract, `treasury` funds
    /// recycling rewards (must auth on every reward), and `token` is the
    /// Stellar Asset Contract address used for transfers (e.g. the native
    /// XLM SAC).
    pub fn initialize(env: Env, admin: Address, treasury: Address, token: Address) {
        let storage = env.storage().instance();
        if storage.has(&DataKey::Admin) {
            panic_with_error(&env, Error::AlreadyInitialized);
        }
        storage.set(&DataKey::Admin, &admin);
        storage.set(&DataKey::Treasury, &treasury);
        storage.set(&DataKey::Token, &token);
        storage.set(&DataKey::Paused, &false);
        storage.set(&DataKey::TotalRewarded, &0i128);
        storage.set(&DataKey::TotalPurchased, &0i128);
        storage.extend_ttl(TTL_THRESHOLD, TTL_BUMP);

        env.events()
            .publish((symbol_short!("init"), admin), token);
    }

    /// Admin: rotate ownership.
    pub fn set_admin(env: Env, new_admin: Address) {
        let admin = require_admin(&env);
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &new_admin);
        bump_ttl(&env);
        env.events()
            .publish((symbol_short!("set_admin"), admin), new_admin);
    }

    /// Admin: change the treasury account that funds recycling rewards.
    pub fn set_treasury(env: Env, new_treasury: Address) {
        let admin = require_admin(&env);
        admin.require_auth();
        env.storage()
            .instance()
            .set(&DataKey::Treasury, &new_treasury);
        bump_ttl(&env);
        env.events()
            .publish((symbol_short!("set_trsy"), admin), new_treasury);
    }

    /// Admin: pause / resume reward + purchase flows.
    pub fn set_paused(env: Env, paused: bool) {
        let admin = require_admin(&env);
        admin.require_auth();
        env.storage().instance().set(&DataKey::Paused, &paused);
        bump_ttl(&env);
        env.events()
            .publish((symbol_short!("paused"), admin), paused);
    }

    /// Treasury authorizes a recycling reward to `student`.
    /// Transfers `amount` (in token stroops) from the treasury to the student
    /// via the configured token contract, then updates the student's stats.
    /// `reason` is recorded in the emitted event for off-chain bookkeeping.
    pub fn reward_recycle(
        env: Env,
        student: Address,
        amount: i128,
        reason: String,
    ) -> i128 {
        require_not_paused(&env);
        let treasury = require_treasury(&env);
        treasury.require_auth();
        if amount <= 0 {
            panic_with_error(&env, Error::InvalidAmount);
        }

        let token_addr = require_token(&env);
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(&treasury, &student, &amount);

        let mut stats = read_user_stats(&env, &student);
        stats.recycled_count = stats.recycled_count.saturating_add(1);
        stats.total_earned = stats.total_earned.saturating_add(amount);
        write_user_stats(&env, &student, &stats);

        let prev_total: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalRewarded)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalRewarded, &prev_total.saturating_add(amount));
        bump_ttl(&env);

        env.events()
            .publish((symbol_short!("recycle"), student), (amount, reason));
        amount
    }

    /// Student authorizes a purchase of `amount` from `student` to `merchant`,
    /// memoing the item name. Updates per-user and per-merchant stats.
    pub fn purchase(
        env: Env,
        student: Address,
        merchant: Address,
        amount: i128,
        item: String,
    ) {
        require_not_paused(&env);
        require_admin_present(&env);
        student.require_auth();
        if amount <= 0 {
            panic_with_error(&env, Error::InvalidAmount);
        }

        let token_addr = require_token(&env);
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(&student, &merchant, &amount);

        let mut user = read_user_stats(&env, &student);
        user.purchase_count = user.purchase_count.saturating_add(1);
        user.total_spent = user.total_spent.saturating_add(amount);
        write_user_stats(&env, &student, &user);

        let mut m = read_merchant_stats(&env, &merchant);
        m.purchase_count = m.purchase_count.saturating_add(1);
        m.total_received = m.total_received.saturating_add(amount);
        write_merchant_stats(&env, &merchant, &m);

        let prev_total: i128 = env
            .storage()
            .instance()
            .get(&DataKey::TotalPurchased)
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalPurchased, &prev_total.saturating_add(amount));
        bump_ttl(&env);

        env.events()
            .publish((symbol_short!("purchase"), student, merchant), (amount, item));
    }

    pub fn get_user_stats(env: Env, user: Address) -> UserStats {
        read_user_stats(&env, &user)
    }

    pub fn get_merchant_stats(env: Env, merchant: Address) -> MerchantStats {
        read_merchant_stats(&env, &merchant)
    }

    pub fn get_admin(env: Env) -> Address {
        require_admin(&env)
    }

    pub fn get_treasury(env: Env) -> Address {
        require_treasury(&env)
    }

    pub fn get_token(env: Env) -> Address {
        require_token(&env)
    }

    pub fn is_paused(env: Env) -> bool {
        env.storage()
            .instance()
            .get(&DataKey::Paused)
            .unwrap_or(false)
    }

    pub fn total_rewarded(env: Env) -> i128 {
        env.storage()
            .instance()
            .get(&DataKey::TotalRewarded)
            .unwrap_or(0)
    }

    pub fn total_purchased(env: Env) -> i128 {
        env.storage()
            .instance()
            .get(&DataKey::TotalPurchased)
            .unwrap_or(0)
    }
}

fn panic_with_error(env: &Env, err: Error) -> ! {
    soroban_sdk::panic_with_error!(env, err)
}

fn bump_ttl(env: &Env) {
    env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_BUMP);
}

fn require_admin(env: &Env) -> Address {
    env.storage()
        .instance()
        .get::<_, Address>(&DataKey::Admin)
        .unwrap_or_else(|| panic_with_error(env, Error::NotInitialized))
}

fn require_admin_present(env: &Env) {
    if !env.storage().instance().has(&DataKey::Admin) {
        panic_with_error(env, Error::NotInitialized);
    }
}

fn require_treasury(env: &Env) -> Address {
    env.storage()
        .instance()
        .get::<_, Address>(&DataKey::Treasury)
        .unwrap_or_else(|| panic_with_error(env, Error::NotInitialized))
}

fn require_token(env: &Env) -> Address {
    env.storage()
        .instance()
        .get::<_, Address>(&DataKey::Token)
        .unwrap_or_else(|| panic_with_error(env, Error::NotInitialized))
}

fn require_not_paused(env: &Env) {
    let paused: bool = env
        .storage()
        .instance()
        .get(&DataKey::Paused)
        .unwrap_or(false);
    if paused {
        panic_with_error(env, Error::Paused);
    }
}

fn read_user_stats(env: &Env, user: &Address) -> UserStats {
    env.storage()
        .persistent()
        .get(&DataKey::UserStats(user.clone()))
        .unwrap_or_else(UserStats::empty)
}

fn write_user_stats(env: &Env, user: &Address, stats: &UserStats) {
    let key = DataKey::UserStats(user.clone());
    env.storage().persistent().set(&key, stats);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_BUMP);
}

fn read_merchant_stats(env: &Env, merchant: &Address) -> MerchantStats {
    env.storage()
        .persistent()
        .get(&DataKey::MerchantStats(merchant.clone()))
        .unwrap_or_else(MerchantStats::empty)
}

fn write_merchant_stats(env: &Env, merchant: &Address, stats: &MerchantStats) {
    let key = DataKey::MerchantStats(merchant.clone());
    env.storage().persistent().set(&key, stats);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_BUMP);
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::{token, Env, String};

    struct Ctx {
        env: Env,
        client: EcoMintContractClient<'static>,
        admin: Address,
        treasury: Address,
        student: Address,
        merchant: Address,
        token_id: Address,
        token_admin: token::StellarAssetClient<'static>,
        token: token::Client<'static>,
    }

    fn setup() -> Ctx {
        let env = Env::default();
        env.mock_all_auths();

        let admin = Address::generate(&env);
        let treasury = Address::generate(&env);
        let student = Address::generate(&env);
        let merchant = Address::generate(&env);

        let sac_admin = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(sac_admin);
        let token_id = sac.address();
        let token_admin = token::StellarAssetClient::new(&env, &token_id);
        let token = token::Client::new(&env, &token_id);

        token_admin.mint(&treasury, &10_000_000_000); // 1000 XLM
        token_admin.mint(&student, &5_000_000_000); //   500 XLM

        let contract_id = env.register(EcoMintContract, ());
        let client = EcoMintContractClient::new(&env, &contract_id);
        client.initialize(&admin, &treasury, &token_id);

        Ctx {
            env,
            client,
            admin,
            treasury,
            student,
            merchant,
            token_id,
            token_admin,
            token,
        }
    }

    fn s(env: &Env, v: &str) -> String {
        String::from_str(env, v)
    }

    #[test]
    fn initialize_state() {
        let ctx = setup();
        assert_eq!(ctx.client.get_admin(), ctx.admin);
        assert_eq!(ctx.client.get_treasury(), ctx.treasury);
        assert_eq!(ctx.client.get_token(), ctx.token_id);
        assert!(!ctx.client.is_paused());
        assert_eq!(ctx.client.total_rewarded(), 0);
        assert_eq!(ctx.client.total_purchased(), 0);
    }

    #[test]
    #[should_panic(expected = "Error(Contract, #1)")]
    fn cannot_initialize_twice() {
        let ctx = setup();
        ctx.client.initialize(&ctx.admin, &ctx.treasury, &ctx.token_id);
    }

    #[test]
    fn admin_can_rotate() {
        let ctx = setup();
        let new_admin = Address::generate(&ctx.env);
        ctx.client.set_admin(&new_admin);
        assert_eq!(ctx.client.get_admin(), new_admin);
    }

    #[test]
    fn reward_flow_pays_student_and_updates_stats() {
        let ctx = setup();
        let amount: i128 = 1_000_000; // 0.1 XLM in stroops
        let reason = s(&ctx.env, "qr");

        let before = ctx.token.balance(&ctx.student);
        let paid = ctx.client.reward_recycle(&ctx.student, &amount, &reason);
        let after = ctx.token.balance(&ctx.student);

        assert_eq!(paid, amount);
        assert_eq!(after - before, amount);

        let stats = ctx.client.get_user_stats(&ctx.student);
        assert_eq!(stats.recycled_count, 1);
        assert_eq!(stats.total_earned, amount);
        assert_eq!(ctx.client.total_rewarded(), amount);
    }

    #[test]
    #[should_panic(expected = "Error(Contract, #4)")]
    fn reward_zero_amount_panics() {
        let ctx = setup();
        let reason = s(&ctx.env, "qr");
        ctx.client.reward_recycle(&ctx.student, &0, &reason);
    }

    #[test]
    fn purchase_transfers_and_records_stats() {
        let ctx = setup();
        let item = s(&ctx.env, "Akdeniz Salata Bowl");
        let amount: i128 = 2_800_000; // 0.28 XLM

        let s_before = ctx.token.balance(&ctx.student);
        let m_before = ctx.token.balance(&ctx.merchant);

        ctx.client
            .purchase(&ctx.student, &ctx.merchant, &amount, &item);

        let s_after = ctx.token.balance(&ctx.student);
        let m_after = ctx.token.balance(&ctx.merchant);
        assert_eq!(s_before - s_after, amount);
        assert_eq!(m_after - m_before, amount);

        let user = ctx.client.get_user_stats(&ctx.student);
        assert_eq!(user.purchase_count, 1);
        assert_eq!(user.total_spent, amount);

        let m = ctx.client.get_merchant_stats(&ctx.merchant);
        assert_eq!(m.purchase_count, 1);
        assert_eq!(m.total_received, amount);

        assert_eq!(ctx.client.total_purchased(), amount);
    }

    #[test]
    #[should_panic(expected = "Error(Contract, #4)")]
    fn purchase_with_zero_panics() {
        let ctx = setup();
        let item = s(&ctx.env, "Free");
        ctx.client.purchase(&ctx.student, &ctx.merchant, &0, &item);
    }

    #[test]
    #[should_panic(expected = "Error(Contract, #6)")]
    fn paused_blocks_purchase() {
        let ctx = setup();
        ctx.client.set_paused(&true);
        let item = s(&ctx.env, "Coffee");
        ctx.client
            .purchase(&ctx.student, &ctx.merchant, &1_000, &item);
    }

    #[test]
    #[should_panic(expected = "Error(Contract, #6)")]
    fn paused_blocks_recycle() {
        let ctx = setup();
        ctx.client.set_paused(&true);
        let reason = s(&ctx.env, "qr");
        ctx.client.reward_recycle(&ctx.student, &1_000, &reason);
    }

    #[test]
    fn unpause_restores_flow() {
        let ctx = setup();
        ctx.client.set_paused(&true);
        ctx.client.set_paused(&false);
        let item = s(&ctx.env, "Coffee");
        ctx.client
            .purchase(&ctx.student, &ctx.merchant, &1_000, &item);
        assert_eq!(ctx.client.total_purchased(), 1_000);
    }

    #[test]
    fn multiple_rewards_accumulate() {
        let ctx = setup();
        let r = s(&ctx.env, "qr");
        ctx.client.reward_recycle(&ctx.student, &1_000_000, &r);
        ctx.client.reward_recycle(&ctx.student, &1_800_000, &r);
        ctx.client.reward_recycle(&ctx.student, &1_000_000, &r);

        let stats = ctx.client.get_user_stats(&ctx.student);
        assert_eq!(stats.recycled_count, 3);
        assert_eq!(stats.total_earned, 1_000_000 + 1_800_000 + 1_000_000);
        assert_eq!(ctx.client.total_rewarded(), 3_800_000);
    }

    #[test]
    fn set_treasury_updates_source_of_funds() {
        let ctx = setup();
        let new_treasury = Address::generate(&ctx.env);
        ctx.token_admin.mint(&new_treasury, &5_000_000);
        ctx.client.set_treasury(&new_treasury);
        assert_eq!(ctx.client.get_treasury(), new_treasury);

        let r = s(&ctx.env, "qr");
        ctx.client.reward_recycle(&ctx.student, &500_000, &r);
        let stats = ctx.client.get_user_stats(&ctx.student);
        assert_eq!(stats.total_earned, 500_000);
    }
}
