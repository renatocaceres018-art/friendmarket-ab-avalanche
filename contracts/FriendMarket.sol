// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @title FriendMarket: non-transferable academic credits; no monetary value.
/// @notice Never accepts native currency. Only wallet transactions consume test gas.
/// @dev No external calls, token transfers, admin privileges, proxy or upgrade path.
contract FriendMarket {
    uint256 public constant START_CREDITS = 1000;
    uint256 public constant GRACE = 1 days;
    uint256 public constant MAX_DURATION = 365 days;
    enum State { Open, Resolved, Cancelled }
    struct Market {
        address creator;
        address referee;
        string question;
        string criteria;
        uint64 closesAt;
        uint8 category;
        State state;
        bool outcome;
        uint256 yesPool;
        uint256 noPool;
        uint256 remaining;
        uint256 claimedWinningStake;
        string resolutionNote;
    }
    struct Position { uint256 amount; bool yes; bool claimed; uint64 blockNumber; }
    uint256 public marketCount;
    uint256 public totalIssued;
    uint256 public totalLocked;
    uint256 public totalBurned;
    mapping(uint256 => Market) private markets;
    mapping(address => bool) public registered;
    mapping(address => uint256) public credits;
    mapping(uint256 => mapping(address => bool)) public invited;
    mapping(uint256 => mapping(address => Position)) public positions;
    mapping(address => uint256[]) private history;

    event Registered(address indexed player, uint256 amount);
    event MarketCreated(uint256 indexed id, address indexed creator, address indexed referee);
    event Participated(uint256 indexed id, address indexed player, bool yes, uint256 amount);
    event Resolved(uint256 indexed id, bool outcome, string evidence);
    event Cancelled(uint256 indexed id, string reason);
    event Claimed(uint256 indexed id, address indexed player, uint256 amount);
    event RoundingBurned(uint256 indexed id, uint256 amount);

    modifier exists(uint256 id) {
        require(id > 0 && id <= marketCount, "Unknown market"); _;
    }
    function version() external pure returns (string memory) { return "FriendMarket/1.0.0"; }
    function register() external {
        require(!registered[msg.sender], "Already registered");
        registered[msg.sender] = true;
        credits[msg.sender] = START_CREDITS;
        totalIssued += START_CREDITS;
        emit Registered(msg.sender, START_CREDITS);
    }
    function createMarket(string calldata question, string calldata criteria, address referee,
        uint64 closesAt, uint8 category, address[] calldata friends) external returns (uint256 id) {
        require(registered[msg.sender], "Register first");
        require(bytes(question).length > 0 && bytes(question).length <= 280, "Question length");
        require(bytes(criteria).length > 0 && bytes(criteria).length <= 1200, "Criteria length");
        require(referee != address(0), "Invalid referee");
        require(closesAt > block.timestamp && closesAt <= block.timestamp + MAX_DURATION, "Invalid deadline");
        require(category <= 4, "Invalid category");
        require(friends.length > 0 && friends.length <= 20, "1 to 20 friends");
        id = ++marketCount;
        Market storage m = markets[id];
        m.creator = msg.sender; m.referee = referee;
        m.question = question; m.criteria = criteria; m.closesAt = closesAt; m.category = category;
        invited[id][msg.sender] = true;
        for (uint256 i; i < friends.length; ++i) {
            require(friends[i] != address(0), "Invalid friend");
            invited[id][friends[i]] = true;
        }
        emit MarketCreated(id, msg.sender, referee);
    }
    function getMarket(uint256 id) external view exists(id) returns (Market memory) { return markets[id]; }
    function historyCount(address player) external view returns (uint256) { return history[player].length; }
    function historyAt(address player, uint256 index) external view returns (uint256) { return history[player][index]; }
    function participate(uint256 id, bool yes, uint256 amount) external exists(id) {
        Market storage m = markets[id];
        require(m.state == State.Open && block.timestamp < m.closesAt, "Closed");
        require(registered[msg.sender] && invited[id][msg.sender], "Not eligible");
        require(msg.sender != m.referee, "Referee cannot play");
        require(positions[id][msg.sender].amount == 0, "Already participated");
        require(amount > 0 && amount <= credits[msg.sender], "Invalid amount");
        credits[msg.sender] -= amount;
        positions[id][msg.sender] = Position(amount, yes, false, uint64(block.number));
        history[msg.sender].push(id);
        if (yes) m.yesPool += amount; else m.noPool += amount;
        m.remaining += amount;
        totalLocked += amount;
        emit Participated(id, msg.sender, yes, amount);
    }
    function resolve(uint256 id, bool outcome, string calldata evidence) external exists(id) {
        Market storage m = markets[id];
        require(msg.sender == m.referee, "Only referee");
        require(m.state == State.Open && block.timestamp >= m.closesAt, "Not ready");
        require(block.timestamp < uint256(m.closesAt) + GRACE, "Resolution expired");
        require(bytes(evidence).length > 0 && bytes(evidence).length <= 600, "Evidence length");
        if (m.yesPool == 0 || m.noPool == 0) {
            _cancel(id, "Empty side: refund all");
        } else {
            m.state = State.Resolved; m.outcome = outcome; m.resolutionNote = evidence;
            emit Resolved(id, outcome, evidence);
        }
    }
    /// @notice Creator can withdraw an empty market; referee can void an ambiguous event after close.
    function cancel(uint256 id, string calldata reason) external exists(id) {
        Market storage m = markets[id];
        require(m.state == State.Open, "Not open");
        require((msg.sender == m.creator && m.yesPool + m.noPool == 0) ||
            (msg.sender == m.referee && block.timestamp >= m.closesAt), "Cannot cancel");
        require(bytes(reason).length > 0 && bytes(reason).length <= 600, "Evidence length");
        _cancel(id, reason);
    }
    function cancelExpired(uint256 id) external exists(id) {
        Market storage m = markets[id];
        require(m.state == State.Open && block.timestamp >= uint256(m.closesAt) + GRACE, "Not expired");
        _cancel(id, "Referee timeout: 24 hours");
    }
    function _cancel(uint256 id, string memory reason) private {
        markets[id].state = State.Cancelled; markets[id].resolutionNote = reason;
        emit Cancelled(id, reason);
    }
    /// @dev Floor rounding, independent of claim order. Dust burns only after every winner claims.
    function claimable(uint256 id, address player) public view exists(id) returns (uint256) {
        Market storage m = markets[id]; Position storage p = positions[id][player];
        if (p.amount == 0 || p.claimed || m.state == State.Open) return 0;
        if (m.state == State.Cancelled) return p.amount;
        if (p.yes != m.outcome) return 0;
        return Math.mulDiv(p.amount, m.yesPool + m.noPool, m.outcome ? m.yesPool : m.noPool);
    }
    function claim(uint256 id) external exists(id) {
        uint256 amount = claimable(id, msg.sender);
        require(amount > 0, "Nothing to claim");
        Market storage m = markets[id]; Position storage p = positions[id][msg.sender];
        p.claimed = true;
        m.remaining -= amount; totalLocked -= amount; credits[msg.sender] += amount;
        if (m.state == State.Resolved) {
            m.claimedWinningStake += p.amount;
            if (m.claimedWinningStake == (m.outcome ? m.yesPool : m.noPool) && m.remaining > 0) {
                uint256 dust = m.remaining;
                totalBurned += dust; totalLocked -= dust; m.remaining = 0;
                emit RoundingBurned(id, dust);
            }
        }
        emit Claimed(id, msg.sender, amount);
    }
}
