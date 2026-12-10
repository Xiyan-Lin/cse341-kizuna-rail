import { Router } from 'express';
import { trainsApi } from './trains.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';

import { accountApi, adminStatusApi } from '../controllers/auth.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';

import { createTrip, updateTrip, deleteTrip, requireTripCsrf } from '../controllers/trips-write.js';
const router = Router();
/**
 * @openapi
 * /api/account:
 *   get:
 *     tags: [Authentication]
 *     summary: Current signed-in user
 *     security:
 *       - sessionCookie: []
 *     responses:
 *       '200':
 *         description: Safe user information
 *       '401':
 *         description: Authentication required
 *       '500':
 *         description: Unexpected server error
 */
router.get('/api/account', requireApiLogin, accountApi);
/**
 * @openapi
 * /api/admin/status:
 *   get:
 *     tags: [Authentication]
 *     summary: Admin-only status
 *     security:
 *       - sessionCookie: []
 *     responses:
 *       '200':
 *         description: Admin access granted
 *       '401':
 *         description: Authentication required
 *       '403':
 *         description: Forbidden
 *       '500':
 *         description: Unexpected server error
 */
router.get('/api/admin/status', requireApiRole('admin'), adminStatusApi);

/**
 * @openapi
 * {
 *   "/api/trips": {
 *     "get": {
 *       "tags": [
 *         "Trips"
 *       ],
 *       "summary": "Search and filter paginated trips",
 *       "parameters": [
 *         {
 *           "name": "page",
 *           "in": "query",
 *           "schema": {
 *             "type": "integer",
 *             "default": 1,
 *             "minimum": 1,
 *             "maximum": 100000
 *           }
 *         },
 *         {
 *           "name": "limit",
 *           "in": "query",
 *           "schema": {
 *             "type": "integer",
 *             "default": 10,
 *             "minimum": 1,
 *             "maximum": 50
 *           }
 *         },
 *         {
 *           "name": "sort",
 *           "in": "query",
 *           "schema": {
 *             "type": "string",
 *             "enum": [
 *               "id",
 *               "name",
 *               "distance",
 *               "region",
 *               "bestSeason"
 *             ],
 *             "default": "name"
 *           }
 *         },
 *         {
 *           "name": "order",
 *           "in": "query",
 *           "schema": {
 *             "type": "string",
 *             "enum": [
 *               "asc",
 *               "desc"
 *             ],
 *             "default": "asc"
 *           }
 *         },
 *         {
 *           "name": "q",
 *           "in": "query",
 *           "description": "MongoDB text search of trip names and descriptions",
 *           "schema": {
 *             "type": "string",
 *             "minLength": 1,
 *             "maxLength": 100
 *           }
 *         },
 *         {
 *           "name": "region",
 *           "in": "query",
 *           "schema": {
 *             "type": "string",
 *             "enum": [
 *               "central",
 *               "northern",
 *               "kansai",
 *               "hokkaido"
 *             ]
 *           }
 *         },
 *         {
 *           "name": "season",
 *           "in": "query",
 *           "schema": {
 *             "type": "string",
 *             "enum": [
 *               "spring",
 *               "summer",
 *               "autumn",
 *               "winter"
 *             ]
 *           }
 *         }
 *       ],
 *       "responses": {
 *         "200": {
 *           "description": "Paged trips and metadata",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "type": "object",
 *                 "required": [
 *                   "data",
 *                   "pagination",
 *                   "query"
 *                 ],
 *                 "properties": {
 *                   "data": {
 *                     "type": "array",
 *                     "items": {
 *                       "$ref": "#/components/schemas/Trip"
 *                     }
 *                   },
 *                   "pagination": {
 *                     "type": "object",
 *                     "required": [
 *                       "page",
 *                       "limit",
 *                       "totalItems",
 *                       "totalPages",
 *                       "hasNextPage",
 *                       "hasPreviousPage"
 *                     ],
 *                     "properties": {
 *                       "page": {
 *                         "type": "integer"
 *                       },
 *                       "limit": {
 *                         "type": "integer"
 *                       },
 *                       "totalItems": {
 *                         "type": "integer"
 *                       },
 *                       "totalPages": {
 *                         "type": "integer"
 *                       },
 *                       "hasNextPage": {
 *                         "type": "boolean"
 *                       },
 *                       "hasPreviousPage": {
 *                         "type": "boolean"
 *                       }
 *                     }
 *                   },
 *                   "query": {
 *                     "type": "object",
 *                     "required": [
 *                       "sort",
 *                       "order"
 *                     ],
 *                     "properties": {
 *                       "q": {
 *                         "type": "string"
 *                       },
 *                       "region": {
 *                         "type": "string"
 *                       },
 *                       "season": {
 *                         "type": "string"
 *                       },
 *                       "sort": {
 *                         "type": "string"
 *                       },
 *                       "order": {
 *                         "type": "string"
 *                       }
 *                     }
 *                   }
 *                 }
 *               }
 *             }
 *           }
 *         },
 *         "400": {
 *           "description": "Invalid query parameters",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "type": "object",
 *                 "properties": {
 *                   "errors": {
 *                     "type": "array",
 *                     "items": {
 *                       "type": "object",
 *                       "properties": {
 *                         "field": {
 *                           "type": "string"
 *                         },
 *                         "message": {
 *                           "type": "string"
 *                         }
 *                       }
 *                     }
 *                   }
 *                 }
 *               }
 *             }
 *           }
 *         },
 *         "500": {
 *           "description": "Unexpected server error",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         }
 *       }
 *     }
 *   }
 * }
 */
router.get('/api/trips', getAllTrips);
/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     tags: [Trips]
 *     summary: Get trip by public ID
 *     parameters:
 *     - in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *       example: alpine-panorama
 *     responses:
 *       '200':
 *         description: Matching trip
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Trip'
 *       '404':
 *         description: Trip not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       '500':
 *         description: Unexpected server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/api/trips/:id', getTripById);
router.get('/api/trains', trainsApi);
/**
 * @openapi
 * {
 *   "/api/trips": {
 *     "post": {
 *       "tags": [
 *         "Trips"
 *       ],
 *       "summary": "Create trip (admin)",
 *       "security": [
 *         {
 *           "sessionCookie": []
 *         }
 *       ],
 *       "parameters": [
 *         {
 *           "name": "X-CSRF-Token",
 *           "in": "header",
 *           "required": true,
 *           "schema": {
 *             "type": "string"
 *           },
 *           "description": "Token from signed-in admin page hidden _csrf field."
 *         }
 *       ],
 *       "requestBody": {
 *         "required": true,
 *         "content": {
 *           "application/json": {
 *             "schema": {
 *               "type": "object",
 *               "additionalProperties": false,
 *               "required": [
 *                 "id",
 *                 "name",
 *                 "description",
 *                 "region",
 *                 "startStation",
 *                 "endStation",
 *                 "duration",
 *                 "distance",
 *                 "highlights",
 *                 "bestSeason",
 *                 "operatingMonths"
 *               ],
 *               "properties": {
 *                 "id": {
 *                   "type": "string"
 *                 },
 *                 "name": {
 *                   "type": "string"
 *                 },
 *                 "description": {
 *                   "type": "string"
 *                 },
 *                 "region": {
 *                   "type": "string"
 *                 },
 *                 "startStation": {
 *                   "type": "string"
 *                 },
 *                 "endStation": {
 *                   "type": "string"
 *                 },
 *                 "duration": {
 *                   "type": "string"
 *                 },
 *                 "bestSeason": {
 *                   "type": "string"
 *                 },
 *                 "imageUrl": {
 *                   "type": "string"
 *                 },
 *                 "distance": {
 *                   "type": "number",
 *                   "minimum": 0
 *                 },
 *                 "highlights": {
 *                   "type": "array",
 *                   "items": {
 *                     "type": "string"
 *                   }
 *                 },
 *                 "operatingMonths": {
 *                   "type": "array",
 *                   "items": {
 *                     "type": "integer",
 *                     "minimum": 1,
 *                     "maximum": 12
 *                   }
 *                 }
 *               }
 *             }
 *           }
 *         }
 *       },
 *       "responses": {
 *         "201": {
 *           "description": "Saved trip",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Trip"
 *               }
 *             }
 *           }
 *         },
 *         "400": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "401": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "403": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "404": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "409": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "500": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         }
 *       }
 *     }
 *   },
 *   "/api/trips/{id}": {
 *     "put": {
 *       "tags": [
 *         "Trips"
 *       ],
 *       "summary": "Replace trip fields (admin)",
 *       "security": [
 *         {
 *           "sessionCookie": []
 *         }
 *       ],
 *       "parameters": [
 *         {
 *           "name": "id",
 *           "in": "path",
 *           "required": true,
 *           "schema": {
 *             "type": "string"
 *           }
 *         },
 *         {
 *           "name": "X-CSRF-Token",
 *           "in": "header",
 *           "required": true,
 *           "schema": {
 *             "type": "string"
 *           },
 *           "description": "Token from signed-in admin page hidden _csrf field."
 *         }
 *       ],
 *       "requestBody": {
 *         "required": true,
 *         "content": {
 *           "application/json": {
 *             "schema": {
 *               "type": "object",
 *               "additionalProperties": false,
 *               "required": [
 *                 "name",
 *                 "description",
 *                 "region",
 *                 "startStation",
 *                 "endStation",
 *                 "duration",
 *                 "distance",
 *                 "highlights",
 *                 "bestSeason",
 *                 "operatingMonths"
 *               ],
 *               "properties": {
 *                 "name": {
 *                   "type": "string"
 *                 },
 *                 "description": {
 *                   "type": "string"
 *                 },
 *                 "region": {
 *                   "type": "string"
 *                 },
 *                 "startStation": {
 *                   "type": "string"
 *                 },
 *                 "endStation": {
 *                   "type": "string"
 *                 },
 *                 "duration": {
 *                   "type": "string"
 *                 },
 *                 "bestSeason": {
 *                   "type": "string"
 *                 },
 *                 "imageUrl": {
 *                   "type": "string"
 *                 },
 *                 "distance": {
 *                   "type": "number",
 *                   "minimum": 0
 *                 },
 *                 "highlights": {
 *                   "type": "array",
 *                   "items": {
 *                     "type": "string"
 *                   }
 *                 },
 *                 "operatingMonths": {
 *                   "type": "array",
 *                   "items": {
 *                     "type": "integer",
 *                     "minimum": 1,
 *                     "maximum": 12
 *                   }
 *                 }
 *               }
 *             }
 *           }
 *         }
 *       },
 *       "responses": {
 *         "200": {
 *           "description": "Saved trip",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Trip"
 *               }
 *             }
 *           }
 *         },
 *         "400": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "401": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "403": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "404": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "409": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "500": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         }
 *       }
 *     },
 *     "delete": {
 *       "tags": [
 *         "Trips"
 *       ],
 *       "summary": "Delete unreferenced trip (admin)",
 *       "security": [
 *         {
 *           "sessionCookie": []
 *         }
 *       ],
 *       "parameters": [
 *         {
 *           "name": "id",
 *           "in": "path",
 *           "required": true,
 *           "schema": {
 *             "type": "string"
 *           }
 *         },
 *         {
 *           "name": "X-CSRF-Token",
 *           "in": "header",
 *           "required": true,
 *           "schema": {
 *             "type": "string"
 *           },
 *           "description": "Token from signed-in admin page hidden _csrf field."
 *         }
 *       ],
 *       "responses": {
 *         "204": {
 *           "description": "Deleted"
 *         },
 *         "400": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "401": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "403": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "404": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "409": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         },
 *         "500": {
 *           "description": "Request rejected",
 *           "content": {
 *             "application/json": {
 *               "schema": {
 *                 "$ref": "#/components/schemas/Error"
 *               }
 *             }
 *           }
 *         }
 *       }
 *     }
 *   }
 * }
 */
router.post('/api/trips', requireApiRole('admin'), requireTripCsrf, createTrip);
router.put('/api/trips/:id', requireApiRole('admin'), requireTripCsrf, updateTrip);
router.delete('/api/trips/:id', requireApiRole('admin'), requireTripCsrf, deleteTrip);
export default router;
