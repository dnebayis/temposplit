// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title BillSplitter for Tempo (Multi-Token Support)
 * @author Antigravity (Advanced Agentic Coding)
 * @notice A contract to split bills using any TIP-20 stablecoin on Tempo.
 */

interface ITIP20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract BillSplitter {
    struct Bill {
        uint256 id;
        address creator;
        string description;
        address token; // The specific stablecoin for this bill
        uint256 totalAmount;
        uint256 amountPerPerson;
        uint256 totalPeople;
        uint256 paidCount;
        bool active;
    }

    mapping(uint256 => Bill) public bills;
    mapping(uint256 => mapping(address => bool)) public hasPaid;
    uint256 public billCount;

    event BillCreated(uint256 indexed billId, address indexed creator, string description, address token, uint256 amountPerPerson);
    event BillPaid(uint256 indexed billId, address indexed payer, uint256 amount);
    event BillClosed(uint256 indexed billId);

    function createBill(string memory _desc, address _token, uint256 _totalAmount, uint256 _people) public returns (uint256) {
        require(_people > 0, "At least one person needed");
        require(_totalAmount > 0, "Amount must be greater than 0");
        require(_token != address(0), "Invalid token address");

        billCount++;
        uint256 perPerson = _totalAmount / _people;
        
        bills[billCount] = Bill({
            id: billCount,
            creator: msg.sender,
            description: _desc,
            token: _token,
            totalAmount: _totalAmount,
            amountPerPerson: perPerson,
            totalPeople: _people,
            paidCount: 0,
            active: true
        });

        emit BillCreated(billCount, msg.sender, _desc, _token, perPerson);
        return billCount;
    }

    function payBill(uint256 _billId) public {
        Bill storage bill = bills[_billId];
        require(bill.active, "Bill is not active");
        require(!hasPaid[_billId][msg.sender], "You have already paid this bill");
        require(bill.paidCount < bill.totalPeople, "Bill is already fully paid");

        // Use the token specified in the bill
        bool success = ITIP20(bill.token).transferFrom(msg.sender, bill.creator, bill.amountPerPerson);
        require(success, "Payment failed. Check your balance and allowance.");
        
        hasPaid[_billId][msg.sender] = true;
        bill.paidCount++;
        
        emit BillPaid(_billId, msg.sender, bill.amountPerPerson);

        if (bill.paidCount == bill.totalPeople) {
            bill.active = false;
            emit BillClosed(_billId);
        }
    }

    function getBillStatus(uint256 _billId) public view returns (
        string memory description,
        address token,
        uint256 amountPerPerson,
        uint256 paidCount,
        uint256 totalPeople,
        bool active
    ) {
        Bill storage bill = bills[_billId];
        return (bill.description, bill.token, bill.amountPerPerson, bill.paidCount, bill.totalPeople, bill.active);
    }
}
