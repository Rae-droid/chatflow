#!/usr/bin/env node

/**
 * Testing utility for contact sync feature
 * Run from browser console or as a Node script
 * Usage: node scripts/test-contact-sync.js
 */

// For Node.js usage
const fetch = global.fetch || require('node-fetch');

// Test data - simulating device contacts
const TEST_CONTACTS = [
  {
    name: 'Alice Smith',
    phone_number: '+15550101',
    email: 'alice@example.com',
  },
  {
    name: 'Bob Johnson',
    phone_number: '+15550102',
    email: 'bob@example.com',
  },
  {
    name: 'Charlie Brown',
    phone_number: '+15550103',
  },
  {
    name: 'Diana Prince',
    phone_number: '+15550104',
    email: 'diana@example.com',
  },
  {
    name: 'Eve Wilson',
    phone_number: '+15550105',
  },
  {
    name: 'Unknown Contact',
    phone_number: '+14155552671', // Non-demo number
  },
];

class ContactSyncTester {
  constructor(token) {
    this.token = token;
    this.baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  }

  async testDemoLogin(accountIndex) {
    console.log(`\n[TEST] Demo Login - Account Index: ${accountIndex}`);
    try {
      const response = await fetch(`${this.baseUrl}/api/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoAccountIndex: accountIndex }),
      });

      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }

      const data = await response.json();
      console.log('✓ Demo login successful');
      console.log('  User:', data.user.display_name);
      console.log('  Token:', data.token.substring(0, 20) + '...');
      return data.token;
    } catch (error) {
      console.error('✗ Demo login failed:', error.message);
      return null;
    }
  }

  async testContactSync(contacts = TEST_CONTACTS) {
    console.log(`\n[TEST] Contact Sync - ${contacts.length} contacts`);

    if (!this.token) {
      console.error('✗ No auth token available');
      return null;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/contacts/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({ contacts }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Status ${response.status}`);
      }

      console.log('✓ Contact sync successful');
      console.log(`  Processed: ${data.contactsProcessed} contacts`);
      console.log(`  Matches: ${data.matchesFound}`);
      return data;
    } catch (error) {
      console.error('✗ Contact sync failed:', error.message);
      return null;
    }
  }

  async testGetMatches(minScore = 50) {
    console.log(`\n[TEST] Get Contact Matches - Min Score: ${minScore}`);

    if (!this.token) {
      console.error('✗ No auth token available');
      return null;
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/api/contacts/matches?minScore=${minScore}&limit=100`,
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }

      const data = await response.json();
      console.log('✓ Get matches successful');
      console.log(`  Total matches: ${data.total}`);

      if (data.matches && data.matches.length > 0) {
        console.log('  Matches:');
        data.matches.forEach((match) => {
          console.log(
            `    - ${match.contact.name} → ${match.matched_user.display_name} (${match.match_score}%)`
          );
        });
      }

      return data;
    } catch (error) {
      console.error('✗ Get matches failed:', error.message);
      return null;
    }
  }

  async testSyncStatus() {
    console.log('\n[TEST] Get Sync Status');

    if (!this.token) {
      console.error('✗ No auth token available');
      return null;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/contacts/sync`, {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }

      const data = await response.json();
      console.log('✓ Get sync status successful');
      console.log(`  Contacts: ${data.contactCount}`);
      console.log(`  Matches: ${data.matchCount}`);
      if (data.lastSync) {
        console.log(`  Last sync: ${new Date(data.lastSync.synced_at).toLocaleString()}`);
      }

      return data;
    } catch (error) {
      console.error('✗ Get sync status failed:', error.message);
      return null;
    }
  }

  async testRateLimiting() {
    console.log('\n[TEST] Rate Limiting (sync same contacts twice)');

    if (!this.token) {
      console.error('✗ No auth token available');
      return;
    }

    // First sync
    console.log('  Attempt 1: First sync');
    const result1 = await this.testContactSync([TEST_CONTACTS[0]]);

    if (!result1) return;

    // Immediate second sync (should be allowed for demo)
    console.log('  Attempt 2: Immediate second sync');
    const result2 = await this.testContactSync([TEST_CONTACTS[1]]);

    if (result2 && result2.success) {
      console.log('✓ Demo users can sync multiple times');
    }
  }

  async testDataValidation() {
    console.log('\n[TEST] Data Validation');

    if (!this.token) {
      console.error('✗ No auth token available');
      return;
    }

    // Invalid contacts
    const invalidTests = [
      {
        name: 'Empty contacts',
        data: { contacts: [] },
        expectError: true,
      },
      {
        name: 'Missing name',
        data: { contacts: [{ phone_number: '+15550101' }] },
        expectError: true,
      },
      {
        name: 'Missing phone',
        data: { contacts: [{ name: 'John' }] },
        expectError: true,
      },
      {
        name: 'Invalid format',
        data: { contacts: 'not an array' },
        expectError: true,
      },
    ];

    for (const test of invalidTests) {
      try {
        const response = await fetch(`${this.baseUrl}/api/contacts/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.token}`,
          },
          body: JSON.stringify(test.data),
        });

        const isError = !response.ok;
        if (isError === test.expectError) {
          console.log(`  ✓ ${test.name}: Correctly ${isError ? 'rejected' : 'accepted'}`);
        } else {
          console.log(`  ✗ ${test.name}: Unexpected ${isError ? 'error' : 'success'}`);
        }
      } catch (error) {
        console.log(`  ✗ ${test.name}: ${error.message}`);
      }
    }
  }

  async runFullTest() {
    console.log('======================================');
    console.log('  Contact Sync Feature Test Suite');
    console.log('======================================');

    // Login with demo account
    const token = await this.testDemoLogin(0);
    if (!token) {
      console.log('\n✗ Cannot continue without auth token');
      return;
    }

    this.token = token;

    // Run tests
    await this.testSyncStatus();
    await this.testContactSync();
    await this.testGetMatches();
    await this.testGetMatches(100); // High score filter
    await this.testRateLimiting();
    await this.testDataValidation();

    console.log('\n======================================');
    console.log('  Test Suite Complete');
    console.log('======================================\n');
  }
}

// Browser usage
if (typeof window !== 'undefined') {
  window.ContactSyncTester = ContactSyncTester;
  console.log('ContactSyncTester loaded. Usage:');
  console.log('  const tester = new ContactSyncTester();');
  console.log('  await tester.runFullTest();');
} else {
  // Node.js usage
  const tester = new ContactSyncTester();
  tester.runFullTest().catch(console.error);
}

module.exports = ContactSyncTester;
