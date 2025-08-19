# Music Licensing and Royalty Distribution System

A comprehensive blockchain-based system for managing music licensing, royalty distribution, and copyright protection built on the Stacks blockchain using Clarity smart contracts.

## Overview

This system provides a transparent and automated solution for the music industry to handle:

- **Performance Rights Management**: Track and manage performance licenses for live venues, radio, streaming platforms
- **Mechanical Licensing**: Handle reproduction rights for physical and digital distribution
- **Royalty Distribution**: Automated calculation and distribution of royalties to rights holders
- **Usage Tracking**: Monitor music usage across multiple platforms and venues
- **Copyright Protection**: Register and protect musical works with immutable blockchain records
- **Collaboration Agreements**: Manage revenue sharing between multiple creators and rights holders

## System Architecture

The system consists of five interconnected smart contracts:

### 1. Music Registry Contract (`music-registry.clar`)
- Registers musical works with metadata
- Manages ownership and rights holder information
- Handles work identification and cataloging
- Stores ISRC codes and other industry identifiers

### 2. Licensing Management Contract (`licensing-management.clar`)
- Issues and manages different types of licenses (performance, mechanical, synchronization)
- Tracks license terms, duration, and territorial restrictions
- Handles license renewals and modifications
- Manages licensing fees and payment terms

### 3. Royalty Distribution Contract (`royalty-distribution.clar`)
- Calculates royalty payments based on usage data and license terms
- Distributes payments to multiple rights holders according to ownership percentages
- Handles different royalty types (performance, mechanical, synchronization)
- Provides transparent payment history and accounting

### 4. Usage Tracking Contract (`usage-tracking.clar`)
- Records music usage events from various platforms and venues
- Tracks play counts, duration, geographic location, and platform type
- Aggregates usage data for royalty calculations
- Provides real-time usage analytics and reporting

### 5. Copyright Protection Contract (`copyright-protection.clar`)
- Registers copyright claims with immutable timestamps
- Handles infringement reporting and dispute resolution
- Manages DMCA takedown requests and responses
- Provides proof of creation and ownership for legal purposes

## Key Features

- **Transparency**: All transactions and royalty calculations are recorded on the blockchain
- **Automation**: Smart contracts automatically distribute royalties based on predefined rules
- **Multi-Party Support**: Handle complex ownership structures with multiple rights holders
- **Real-Time Tracking**: Monitor music usage and royalty generation in real-time
- **Industry Standards**: Compatible with existing music industry identifiers and practices
- **Dispute Resolution**: Built-in mechanisms for handling copyright disputes and infringement claims

## Getting Started

### Prerequisites
- Clarinet CLI installed
- Node.js and npm
- Stacks wallet for testing

### Installation
\`\`\`bash
npm install
clarinet check
clarinet test
\`\`\`

### Testing
\`\`\`bash
npm test
\`\`\`

### Deployment
\`\`\`bash
clarinet deploy --testnet
\`\`\`

## Contract Interactions

### Registering a Musical Work
```clarity
(contract-call? .music-registry register-work 
  "Song Title" 
  "Artist Name" 
  "ISRC123456789" 
  u100) ;; 100% ownership
