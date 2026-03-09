// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title UserRoleRegistry
 * @dev Manages user roles for the ImpactLayer platform
 * Roles: TEACHER, PARENT, AUDITOR, PROGRAM_MANAGER, ADMIN
 */
contract UserRoleRegistry is Ownable {
    enum Role {
        NONE,           // 0 - No role
        TEACHER,        // 1 - Can record attendance
        PARENT,         // 2 - Can confirm attendance
        AUDITOR,        // 3 - Can submit audit reports
        PROGRAM_MANAGER, // 4 - Can create and manage programs
        ADMIN           // 5 - Full access
    }

    mapping(address => Role) public userRoles;
    mapping(address => mapping(uint256 => bool)) public teacherPrograms; // teacher => programId => authorized
    mapping(address => mapping(uint256 => bool)) public parentStudents; // parent => studentId => authorized

    event RoleAssigned(address indexed user, Role role);
    event RoleRevoked(address indexed user, Role role);
    event TeacherProgramAuthorized(address indexed teacher, uint256 indexed programId, bool authorized);
    event ParentStudentAuthorized(address indexed parent, uint256 indexed studentId, bool authorized);

    modifier onlyRole(Role role) {
        require(userRoles[msg.sender] == role || userRoles[msg.sender] == Role.ADMIN, "Insufficient role");
        _;
    }

    modifier requireRole(Role role) {
        require(
            userRoles[msg.sender] == role || 
            userRoles[msg.sender] == Role.ADMIN,
            "Insufficient role"
        );
        _;
    }

    constructor(address initialOwner) Ownable() {
        // Transfer ownership to initialOwner
        _transferOwnership(initialOwner);
        // Owner is automatically ADMIN
        userRoles[initialOwner] = Role.ADMIN;
        emit RoleAssigned(initialOwner, Role.ADMIN);
    }

    /**
     * @dev Assign a role to a user
     */
    function assignRole(address user, Role role) external onlyOwner {
        require(user != address(0), "Invalid address");
        userRoles[user] = role;
        emit RoleAssigned(user, role);
    }

    /**
     * @dev Revoke a user's role
     */
    function revokeRole(address user) external onlyOwner {
        require(user != address(0), "Invalid address");
        Role oldRole = userRoles[user];
        userRoles[user] = Role.NONE;
        emit RoleRevoked(user, oldRole);
    }

    /**
     * @dev Authorize a teacher for a specific program
     */
    function authorizeTeacherForProgram(address teacher, uint256 programId) external onlyOwner {
        require(userRoles[teacher] == Role.TEACHER || userRoles[teacher] == Role.ADMIN, "Not a teacher");
        teacherPrograms[teacher][programId] = true;
        emit TeacherProgramAuthorized(teacher, programId, true);
    }

    /**
     * @dev Revoke teacher authorization for a program
     */
    function revokeTeacherForProgram(address teacher, uint256 programId) external onlyOwner {
        teacherPrograms[teacher][programId] = false;
        emit TeacherProgramAuthorized(teacher, programId, false);
    }

    /**
     * @dev Authorize a parent for a specific student
     */
    function authorizeParentForStudent(address parent, uint256 studentId) external onlyOwner {
        require(userRoles[parent] == Role.PARENT || userRoles[parent] == Role.ADMIN, "Not a parent");
        parentStudents[parent][studentId] = true;
        emit ParentStudentAuthorized(parent, studentId, true);
    }

    /**
     * @dev Revoke parent authorization for a student
     */
    function revokeParentForStudent(address parent, uint256 studentId) external onlyOwner {
        parentStudents[parent][studentId] = false;
        emit ParentStudentAuthorized(parent, studentId, false);
    }

    /**
     * @dev Check if user has a specific role
     */
    function hasRole(address user, Role role) external view returns (bool) {
        return userRoles[user] == role || userRoles[user] == Role.ADMIN;
    }

    /**
     * @dev Check if teacher is authorized for a program
     */
    function isTeacherAuthorizedForProgram(address teacher, uint256 programId) external view returns (bool) {
        return teacherPrograms[teacher][programId] || userRoles[teacher] == Role.ADMIN;
    }

    /**
     * @dev Check if parent is authorized for a student
     */
    function isParentAuthorizedForStudent(address parent, uint256 studentId) external view returns (bool) {
        return parentStudents[parent][studentId] || userRoles[parent] == Role.ADMIN;
    }

    /**
     * @dev Get user's role
     */
    function getUserRole(address user) external view returns (Role) {
        return userRoles[user];
    }
}
