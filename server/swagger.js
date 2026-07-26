import swaggerUi from 'swagger-ui-express';

export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'LeadPulse CRM API Documentation',
    version: '1.0.0',
    description: 'Comprehensive RESTful API for Lead Lifecycle, User Management, and Role-Based Access Control (RBAC)',
    contact: {
      name: 'LeadPulse Support',
      email: 'support@leadpulse.com'
    }
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local Development Server'
    },
    {
      url: 'https://leadpulse-api.onrender.com',
      description: 'Production Server'
    }
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'accessToken',
        description: 'HTTP-only Access Token Cookie'
      },
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Authorization header containing JWT Bearer token'
      }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Jane Smith' },
          email: { type: 'string', example: 'jane@company.com' },
          role: { type: 'string', enum: ['admin', 'member'], example: 'member' },
          created_at: { type: 'string', format: 'date-time', example: '2026-07-26T22:00:00.000Z' }
        }
      },
      Lead: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Acme Corporation' },
          contact_info: { type: 'string', example: 'contact@acme.com | +1 555-0199' },
          status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'closed'], example: 'new' },
          assigned_to: { type: 'integer', nullable: true, example: 2 },
          assigned_to_name: { type: 'string', nullable: true, example: 'Jane Smith' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' }
        }
      },
      LeadNote: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 10 },
          lead_id: { type: 'integer', example: 1 },
          author_id: { type: 'integer', example: 2 },
          author_name: { type: 'string', example: 'Jane Smith' },
          content: { type: 'string', example: 'Scheduled product demo with client.' },
          created_at: { type: 'string', format: 'date-time' }
        }
      },
      ActivityLog: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 15 },
          lead_id: { type: 'integer', example: 1 },
          action: { type: 'string', example: "Status updated from 'new' to 'qualified'" },
          performed_by: { type: 'integer', example: 2 },
          performed_by_name: { type: 'string', example: 'Jane Smith' },
          created_at: { type: 'string', format: 'date-time' }
        }
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          message: { type: 'string', example: 'Invalid request or permission denied' }
        }
      }
    }
  },
  security: [
    { cookieAuth: [] },
    { bearerAuth: [] }
  ],
  paths: {
    '/api/auth/register': {
      post: {
        summary: 'Public User Self-Registration',
        tags: ['Authentication'],
        description: 'Creates a new user account with default role "member". Publicly accessible.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Jane Smith' },
                  email: { type: 'string', example: 'jane@company.com' },
                  password: { type: 'string', example: 'securepass123' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'User successfully created' },
          '400': { description: 'Missing required fields' },
          '409': { description: 'User with email already exists' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        summary: 'User Login',
        tags: ['Authentication'],
        description: 'Authenticates user and returns HTTP-only accessToken and refreshToken cookies.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'jane@company.com' },
                  password: { type: 'string', example: 'securepass123' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Login successful' },
          '401': { description: 'Invalid email or password' }
        }
      }
    },
    '/api/auth/logout': {
      post: {
        summary: 'User Logout',
        tags: ['Authentication'],
        description: 'Clears accessToken and refreshToken HTTP-only cookies.',
        responses: {
          '200': { description: 'Logged out successfully' }
        }
      }
    },
    '/api/auth/me': {
      get: {
        summary: 'Get Current Authenticated User Profile',
        tags: ['Authentication'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        responses: {
          '200': { description: 'Current user profile data' },
          '401': { description: 'Access token is missing or invalid' }
        }
      }
    },
    '/api/users': {
      get: {
        summary: 'List All Users (Admin Only)',
        tags: ['User Management'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        responses: {
          '200': { description: 'List of registered users' },
          '401': { description: 'Unauthenticated' },
          '403': { description: 'Admin role required' }
        }
      }
    },
    '/api/users/{id}/role': {
      patch: {
        summary: 'Assign / Update User Role (Admin Only)',
        tags: ['User Management'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['role'],
                properties: {
                  role: { type: 'string', enum: ['admin', 'member'], example: 'admin' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'User role successfully updated with updated_by info' },
          '400': { description: 'Invalid user ID or role' },
          '403': { description: 'Admin role required' },
          '404': { description: 'User not found' }
        }
      }
    },
    '/api/leads/capture': {
      post: {
        summary: 'Public Lead Capture',
        tags: ['Lead Capture'],
        description: 'Unauthenticated endpoint for public lead submission. Initializes lead with "new" status.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'contact_info'],
                properties: {
                  name: { type: 'string', example: 'Acme Corporation' },
                  contact_info: { type: 'string', example: 'contact@acme.com | +1 555-0199' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Lead successfully captured' },
          '400': { description: 'Missing required lead name or contact information' }
        }
      }
    },
    '/api/leads': {
      get: {
        summary: 'List Leads with Pagination & Filters',
        tags: ['Leads'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['new', 'contacted', 'qualified', 'closed'] } },
          { name: 'assigned_to', in: 'query', schema: { type: 'string' }, description: 'User ID or "unassigned"' },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } }
        ],
        responses: {
          '200': { description: 'Paginated list of leads' },
          '401': { description: 'Unauthenticated' }
        }
      },
      post: {
        summary: 'Create Internal Lead',
        tags: ['Leads'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'contact_info'],
                properties: {
                  name: { type: 'string', example: 'Enterprise Client' },
                  contact_info: { type: 'string', example: 'info@enterprise.com' },
                  status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'closed'], default: 'new' },
                  assigned_to: { type: 'integer', nullable: true, example: 2 }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Lead created successfully' },
          '400': { description: 'Invalid data' }
        }
      }
    },
    '/api/leads/{id}': {
      get: {
        summary: 'Get Single Lead Details (Joined with Notes & Activity)',
        tags: ['Leads'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: {
          '200': { description: 'Lead details with joined notes and activity' },
          '404': { description: 'Lead not found' }
        }
      },
      patch: {
        summary: 'Update Lead Details / Status / Assignment',
        tags: ['Leads'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  contact_info: { type: 'string' },
                  status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'closed'] },
                  assigned_to: { type: 'integer', nullable: true }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Lead updated and activity logged' },
          '404': { description: 'Lead not found' }
        }
      },
      delete: {
        summary: 'Delete Lead (Admin Only)',
        tags: ['Leads'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: {
          '200': { description: 'Lead deleted' },
          '403': { description: 'Admin role required' },
          '404': { description: 'Lead not found' }
        }
      }
    },
    '/api/leads/{id}/status': {
      patch: {
        summary: 'Update Lead Status Stage',
        tags: ['Lead Stages'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'closed'] }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Status updated and activity logged' }
        }
      }
    },
    '/api/leads/{id}/assign': {
      patch: {
        summary: 'Reassign Lead to User',
        tags: ['Lead Assignment'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['assigned_to'],
                properties: {
                  assigned_to: { type: 'integer', nullable: true, example: 2 }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Lead reassigned and activity logged' }
        }
      }
    },
    '/api/leads/{id}/notes': {
      post: {
        summary: 'Add Note to Lead',
        tags: ['Lead Notes'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['content'],
                properties: {
                  content: { type: 'string', example: 'Discussed pricing tier with client.' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Note added successfully' }
        }
      },
      get: {
        summary: 'Get Notes for Lead',
        tags: ['Lead Notes'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: {
          '200': { description: 'List of lead notes' }
        }
      }
    },
    '/api/leads/{id}/activity': {
      get: {
        summary: 'Get Activity Audit Trail for Lead',
        tags: ['Activity Log'],
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: {
          '200': { description: 'Activity history trail' }
        }
      }
    }
  }
};

export const serveSwagger = swaggerUi.serve;
export const setupSwagger = swaggerUi.setup(swaggerSpec);
