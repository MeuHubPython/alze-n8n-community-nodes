import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';

import {
	alzeApiRequest,
	alzeApiRequestAllItems,
	handleCustomFields,
	handlePipelineStages,
	handleContactPhones,
	parseJsonArray,
	parseJsonObjectField,
	toDateOnly,
} from './GenericFunctions';

import {
	contactOperations,
	contactFields,
} from './ContactDescription';

import {
	organizationOperations,
	organizationFields,
} from './OrganizationDescription';

import {
	dealOperations,
	dealFields,
} from './DealDescription';

import {
	activityOperations,
	activityFields,
} from './ActivityDescription';

import {
	productOperations,
	productFields,
} from './ProductDescription';

import {
	processRuleOperations,
	processRuleFields,
} from './ProcessRuleDescription';

import {
	processResultOperations,
	processResultFields,
} from './ProcessResultDescription';

import {
	pipelineOperations,
	pipelineFields,
} from './PipelineDescription';

import {
	stageOperations,
	stageFields,
} from './StageDescription';

import {
	lostReasonOperations,
	lostReasonFields,
} from './LostReasonDescription';

import {
	userOperations,
	userFields,
} from './UserDescription';

import { metaOperations, metaFields } from './MetaDescription';
import { customFieldOperations, customFieldFields } from './CustomFieldDescription';
import { sourceOperations, sourceFields } from './SourceDescription';
import { campaignOperations, campaignFields } from './CampaignDescription';
import { channelOperations, channelFields } from './ChannelDescription';
import { itemCategoryOperations, itemCategoryFields } from './ItemCategoryDescription';
import { activityTypeOperations, activityTypeFields } from './ActivityTypeDescription';
import { tagOperations, tagFields } from './TagDescription';
import { distributionRuleOperations, distributionRuleFields } from './DistributionRuleDescription';
import { webhookOperations, webhookFields } from './WebhookDescription';

// Most DELETE routes answer 204 with no body, so there is no `data` to return.
function deleteResult(responseData: IDataObject | string | undefined, id: string): IDataObject {
	if (responseData && typeof responseData === 'object' && responseData.data && typeof responseData.data === 'object') {
		return responseData.data as IDataObject;
	}
	return { success: true, id };
}

// The API filters by day, while n8n dateTime fields produce ISO strings.
const LIST_DATE_FILTERS = ['created', 'updated', 'closed', 'due', 'completed'].flatMap((field) => [
	`${field}_from`,
	`${field}_to`,
]);

// Deal fields the API validates as `YYYY-MM-DD`
const DEAL_DATE_FIELDS = ['expected_close_date', 'on_hold_until'];

function applyOrderParams(execFuncs: IExecuteFunctions, i: number, qs: IDataObject) {
	let sort: string | undefined;
	try {
		sort = execFuncs.getNodeParameter('sort', i) as string;
	} catch {
		// ignore
	}
	let orderBy: string | undefined;
	try {
		orderBy = execFuncs.getNodeParameter('orderBy', i) as string;
	} catch {
		// ignore
	}
	let orderDirection: string | undefined;
	try {
		orderDirection = execFuncs.getNodeParameter('orderDirection', i) as string;
	} catch {
		// ignore
	}

	if (orderBy) {
		qs.order_by = orderBy;
	}
	if (orderDirection) {
		qs.order_direction = orderDirection;
	}
	if (sort) {
		if (sort.startsWith('-')) {
			qs.order_by = sort.substring(1);
			qs.order_direction = 'desc';
		} else {
			qs.order_by = sort;
			qs.order_direction = 'asc';
		}
	}
}

export class Alze implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Alze',
		name: 'alze',
		icon: 'file:alze.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Consume Alze API resources and perform actions',
		defaults: {
			name: 'Alze',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'alzeApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Activity', value: 'activity' },
					{ name: 'Activity Type', value: 'activityType' },
					{ name: 'Campaign', value: 'campaign' },
					{ name: 'Channel', value: 'channel' },
					{ name: 'Contact', value: 'contact' },
					{ name: 'Custom Field', value: 'customField' },
					{ name: 'Deal', value: 'deal' },
					{ name: 'Distribution Rule', value: 'distributionRule' },
					{ name: 'Item Category', value: 'itemCategory' },
					{ name: 'Lost Reason', value: 'lostReason' },
					{ name: 'Meta', value: 'meta' },
					{ name: 'Organization', value: 'organization' },
					{ name: 'Pipeline', value: 'pipeline' },
					{ name: 'Process Result', value: 'processResult' },
					{ name: 'Process Rule', value: 'processRule' },
					{ name: 'Product', value: 'product' },
					{ name: 'Source', value: 'source' },
					{ name: 'Stage', value: 'stage' },
					{ name: 'Tag', value: 'tag' },
					{ name: 'User', value: 'user' },
					{ name: 'Webhook', value: 'webhook' },
				],
				default: 'contact',
			},
			...contactOperations,
			...contactFields,
			...organizationOperations,
			...organizationFields,
			...dealOperations,
			...dealFields,
			...activityOperations,
			...activityFields,
			...productOperations,
			...productFields,
			...pipelineOperations,
			...pipelineFields,
			...stageOperations,
			...stageFields,
			...lostReasonOperations,
			...lostReasonFields,
			...userOperations,
			...userFields,
			...metaOperations,
			...metaFields,
			...customFieldOperations,
			...customFieldFields,
			...campaignOperations,
			...campaignFields,
			...sourceOperations,
			...sourceFields,
			...channelOperations,
			...channelFields,
			...itemCategoryOperations,
			...itemCategoryFields,
			...activityTypeOperations,
			...activityTypeFields,
			...tagOperations,
			...tagFields,
			...distributionRuleOperations,
			...distributionRuleFields,
			...processRuleOperations,
			...processRuleFields,
			...processResultOperations,
			...processResultFields,
			...webhookOperations,
			...webhookFields,
		],
		usableAsTool: true,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		let responseData;

		// Set before every item: if no branch below matches (an operation that was
		// removed from the node but is still saved in a workflow), the item fails
		// instead of silently returning an empty result or the previous item's data.
		const UNHANDLED = Symbol('unhandled');

		for (let i = 0; i < items.length; i++) {
			try {
				responseData = UNHANDLED as unknown;
				// ==========================================
				//                 CONTACT
				// ==========================================
				if (resource === 'contact') {
					if (operation === 'get') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/contacts/${contactId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/contacts/${contactId}`);
						responseData = deleteResult(responseData, contactId);
					} else if (operation === 'listDeals') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/contacts/${contactId}/deals`, {}, {}, i);
					} else if (operation === 'listActivities') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/contacts/${contactId}/activities`, {}, {}, i);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						handleContactPhones(this.getNode(), body, fields);
						parseJsonObjectField(this.getNode(), body, 'creation_source_meta', 'Creation Source Meta (JSON)');
						responseData = await alzeApiRequest.call(this, 'POST', '/contacts', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						handleContactPhones(this.getNode(), body, fields);
						responseData = await alzeApiRequest.call(this, 'PUT', `/contacts/${contactId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						handleCustomFields(this.getNode(), body, fields);
						handleContactPhones(this.getNode(), body, fields);
						responseData = await alzeApiRequest.call(this, 'PATCH', `/contacts/${contactId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/contacts', {}, qs, i);
					}
				}

				// ==========================================
				//              ORGANIZATION
				// ==========================================
				else if (resource === 'organization') {
					if (operation === 'get') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/organizations/${organizationId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/organizations/${organizationId}`);
						responseData = deleteResult(responseData, organizationId);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						responseData = await alzeApiRequest.call(this, 'POST', '/organizations', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						responseData = await alzeApiRequest.call(this, 'PUT', `/organizations/${organizationId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						handleCustomFields(this.getNode(), body, fields);
						responseData = await alzeApiRequest.call(this, 'PATCH', `/organizations/${organizationId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/organizations', {}, qs, i);
					} else if (operation === 'listContacts') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/organizations/${organizationId}/contacts`, {}, {}, i);
					} else if (operation === 'listDeals') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/organizations/${organizationId}/deals`, {}, {}, i);
					} else if (operation === 'listActivities') {
						const organizationId = this.getNodeParameter('organizationId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/organizations/${organizationId}/activities`, {}, {}, i);
					}
				}

				// ==========================================
				//                  DEAL
				// ==========================================
				else if (resource === 'deal') {
					if (operation === 'get') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/deals/${dealId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/deals/${dealId}`);
						responseData = deleteResult(responseData, dealId);
					} else if (operation === 'win') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						// `value` stays a top-level parameter so saved workflows keep sending it.
						// 0 (the default) means "not set": sending it would zero the deal value.
						const value = Number(this.getNodeParameter('value', i, 0));
						const body: IDataObject = {};
						if (Number.isFinite(value) && value !== 0) body.value = value;
						responseData = await alzeApiRequest.call(this, 'PATCH', `/deals/${dealId}/win`, body);
						responseData = responseData.data;
					} else if (operation === 'lose') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const lostReasonId = this.getNodeParameter('lostReasonId', i) as number;
						const body: IDataObject = {};
						if (lostReasonId) body.loss_reason_id = lostReasonId;
						responseData = await alzeApiRequest.call(this, 'PATCH', `/deals/${dealId}/lose`, body);
						responseData = responseData.data;
					} else if (operation === 'stage') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const stageId = this.getNodeParameter('stageIdMove', i) as string;
						const body: IDataObject = { stage_id: stageId };
						responseData = await alzeApiRequest.call(this, 'PATCH', `/deals/${dealId}/stage`, body);
						responseData = responseData.data;
					} else if (operation === 'create') {
						const title = this.getNodeParameter('title', i) as string;
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						const stageId = this.getNodeParameter('stageId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { title, pipeline_id: pipelineId, stage_id: stageId, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						toDateOnly(body, DEAL_DATE_FIELDS);
						parseJsonObjectField(this.getNode(), body, 'creation_source_meta', 'Creation Source Meta (JSON)');
						responseData = await alzeApiRequest.call(this, 'POST', '/deals', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const title = this.getNodeParameter('titleUpdate', i) as string;
						const pipelineId = this.getNodeParameter('pipelineIdUpdate', i) as string;
						const stageId = this.getNodeParameter('stageIdUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { title, pipeline_id: pipelineId, stage_id: stageId, ...fields };
						handleCustomFields(this.getNode(), body, fields);
						toDateOnly(body, DEAL_DATE_FIELDS);
						responseData = await alzeApiRequest.call(this, 'PUT', `/deals/${dealId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.titlePatch) {
							body.title = fields.titlePatch;
							delete body.titlePatch;
						}
						if (fields.pipelineIdPatch) {
							body.pipeline_id = fields.pipelineIdPatch;
							delete body.pipelineIdPatch;
						}
						if (fields.stageIdPatch) {
							body.stage_id = fields.stageIdPatch;
							delete body.stageIdPatch;
						}
						handleCustomFields(this.getNode(), body, fields);
						toDateOnly(body, DEAL_DATE_FIELDS);
						responseData = await alzeApiRequest.call(this, 'PATCH', `/deals/${dealId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						toDateOnly(qs, LIST_DATE_FILTERS);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/deals', {}, qs, i);
					} else if (operation === 'listContacts') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/deals/${dealId}/contacts`, {}, {}, i);
					} else if (operation === 'addContact') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const personId = this.getNodeParameter('personIdAdd', i) as string;
						responseData = await alzeApiRequest.call(this, 'POST', `/deals/${dealId}/contacts`, { person_id: personId });
						responseData = responseData.data;
					} else if (operation === 'removeContact') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const personId = this.getNodeParameter('personIdRemove', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/deals/${dealId}/contacts/${personId}`);
						responseData = deleteResult(responseData, personId);
					} else if (operation === 'listItems') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/deals/${dealId}/items`, {}, {}, i);
					} else if (operation === 'addItem') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const itemId = this.getNodeParameter('itemIdAdd', i) as number;
						const quantity = this.getNodeParameter('quantity', i) as number;
						// 0 (the default) means "use the catalog price": the API only falls back
						// to it when `price` is absent.
						const price = Number(this.getNodeParameter('price', i, 0));
						const body: IDataObject = { item_id: itemId, quantity };
						if (Number.isFinite(price) && price !== 0) body.price = price;
						responseData = await alzeApiRequest.call(this, 'POST', `/deals/${dealId}/items`, body);
						responseData = responseData.data;
					} else if (operation === 'listStageHistory') {
						const qs = { ...(this.getNodeParameter('additionalFields', i) as IDataObject) };
						toDateOnly(qs, ['from', 'to']);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/deal-stage-history', {}, qs, i);
					} else if (operation === 'listNotes') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						responseData = await alzeApiRequestAllItems.call(this, 'GET', `/deals/${dealId}/notes`, {}, qs, i);
					} else if (operation === 'addNote') {
						const dealId = this.getNodeParameter('dealId', i) as string;
						const content = this.getNodeParameter('content', i) as string;
						const pinned = this.getNodeParameter('pinned', i) as boolean;
						const externalSyncCode = this.getNodeParameter('externalSyncCode', i, undefined) as string | undefined;
						const body: IDataObject = { content, pinned };
						if (externalSyncCode) body.external_sync_code = externalSyncCode;
						responseData = await alzeApiRequest.call(this, 'POST', `/deals/${dealId}/notes`, body);
						responseData = responseData.data;
					} else if (operation === 'updateNote') {
						const noteId = this.getNodeParameter('noteId', i) as string;
						const content = this.getNodeParameter('content', i) as string;
						const pinned = this.getNodeParameter('pinned', i) as boolean;
						const externalSyncCode = this.getNodeParameter('externalSyncCode', i, undefined) as string | undefined;
						const body: IDataObject = { content, pinned };
						if (externalSyncCode) body.external_sync_code = externalSyncCode;
						responseData = await alzeApiRequest.call(this, 'PATCH', `/deal-notes/${noteId}`, body);
						responseData = responseData.data;
					} else if (operation === 'deleteNote') {
						const noteId = this.getNodeParameter('noteId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/deal-notes/${noteId}`);
						responseData = deleteResult(responseData, noteId);
					}
				}

				// ==========================================
				//                ACTIVITY
				// ==========================================
				else if (resource === 'activity') {
					if (operation === 'get') {
						const activityId = this.getNodeParameter('activityId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/activities/${activityId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const activityId = this.getNodeParameter('activityId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/activities/${activityId}`);
						responseData = deleteResult(responseData, activityId);
					} else if (operation === 'complete') {
						const activityId = this.getNodeParameter('activityId', i) as string;
						responseData = await alzeApiRequest.call(this, 'PATCH', `/activities/${activityId}/complete`, {});
						responseData = responseData.data;
					} else if (operation === 'create') {
						const title = this.getNodeParameter('title', i) as string;
						const dealId = this.getNodeParameter('dealId', i) as string;
						const dueDate = this.getNodeParameter('dueDate', i) as string;
						let due_date = dueDate;
						if (dueDate && dueDate.includes('T')) {
							due_date = dueDate.split('T')[0];
						}
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { title, deal_id: dealId, due_date, ...fields };
						if (body.due_date && typeof body.due_date === 'string' && body.due_date.includes('T')) {
							body.due_date = (body.due_date as string).split('T')[0];
						}
						responseData = await alzeApiRequest.call(this, 'POST', '/activities', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const activityId = this.getNodeParameter('activityId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (body.due_date && typeof body.due_date === 'string' && body.due_date.includes('T')) {
							body.due_date = (body.due_date as string).split('T')[0];
						}
						responseData = await alzeApiRequest.call(this, 'PUT', `/activities/${activityId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						toDateOnly(qs, LIST_DATE_FILTERS);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/activities', {}, qs, i);
					}
				}

				// ==========================================
				//                 PRODUCT
				// ==========================================
				else if (resource === 'product') {
					if (operation === 'get') {
						const productId = this.getNodeParameter('productId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/items/${productId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const productId = this.getNodeParameter('productId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/items/${productId}`);
						responseData = deleteResult(responseData, productId);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const type = this.getNodeParameter('type', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, type, ...fields };
						// category_id 0 is the field's default, not a real category (FK error)
						if (body.category_id === 0) delete body.category_id;
						responseData = await alzeApiRequest.call(this, 'POST', '/items', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const productId = this.getNodeParameter('productId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const type = this.getNodeParameter('typeUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, type, ...fields };
						// category_id 0 is the field's default, not a real category (FK error)
						if (body.category_id === 0) delete body.category_id;
						responseData = await alzeApiRequest.call(this, 'PUT', `/items/${productId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const productId = this.getNodeParameter('productId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						// category_id 0 is the field's default, not a real category (FK error)
						if (body.category_id === 0) delete body.category_id;
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						if (fields.pricePatch) {
							body.price = fields.pricePatch;
							delete body.pricePatch;
						}
						if (fields.typePatch) {
							body.type = fields.typePatch;
							delete body.typePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/items/${productId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/items', {}, qs, i);
					}
				}

				// ==========================================
				//                PIPELINE
				// ==========================================
				else if (resource === 'pipeline') {
					if (operation === 'get') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/pipelines/${pipelineId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/pipelines/${pipelineId}`);
						responseData = deleteResult(responseData, pipelineId);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						handlePipelineStages(this.getNode(), body, fields);
						delete body.stagesUi;
						delete body.stagesJson;
						responseData = await alzeApiRequest.call(this, 'POST', '/pipelines', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/pipelines/${pipelineId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/pipelines/${pipelineId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/pipelines', {}, qs, i);
					}
				}

				// ==========================================
				//                  STAGE
				// ==========================================
				else if (resource === 'stage') {
					if (operation === 'get') {
						const stageId = this.getNodeParameter('stageId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/stages/${stageId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const stageId = this.getNodeParameter('stageId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/stages/${stageId}`);
						responseData = deleteResult(responseData, stageId);
					} else if (operation === 'create') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { pipeline_id: pipelineId, name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/stages', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const stageId = this.getNodeParameter('stageId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/stages/${stageId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const stageId = this.getNodeParameter('stageId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/stages/${stageId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const pipelineId = this.getNodeParameter('pipelineId', i) as string;
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { pipeline_id: pipelineId, ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/stages', {}, qs, i);
					}
				}

				// ==========================================
				//                LOST REASON
				// ==========================================
				else if (resource === 'lostReason') {
					if (operation === 'get') {
						const lostReasonId = this.getNodeParameter('lostReasonId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/loss-reasons/${lostReasonId}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const lostReasonId = this.getNodeParameter('lostReasonId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/loss-reasons/${lostReasonId}`);
						responseData = deleteResult(responseData, lostReasonId);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/loss-reasons', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const lostReasonId = this.getNodeParameter('lostReasonId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/loss-reasons/${lostReasonId}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const lostReasonId = this.getNodeParameter('lostReasonId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/loss-reasons/${lostReasonId}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/loss-reasons', {}, qs, i);
					}
				}

				// ==========================================
				//                  USER
				// ==========================================
				else if (resource === 'user') {
					if (operation === 'getMe') {
						responseData = await alzeApiRequest.call(this, 'GET', '/users/me');
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/users', {}, qs, i);
					}
				}

				
				// ==========================================
				//                   META
				// ==========================================
				else if (resource === 'meta') {
					if (operation === 'me') {
						responseData = await alzeApiRequest.call(this, 'GET', '/me');
						responseData = responseData.data;
					} else if (operation === 'ping') {
						// `/ping` answers `{ ok, workspace_id, environment, timestamp }`, without `data`
						responseData = await alzeApiRequest.call(this, 'GET', '/ping');
					}
				}

				// ==========================================
				//                CUSTOM FIELD
				// ==========================================
				else if (resource === 'customField') {
					if (operation === 'get') {
						const id = this.getNodeParameter('customFieldId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/custom-fields/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('customFieldId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/custom-fields/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const entity = this.getNodeParameter('entity', i) as string;
						const type = this.getNodeParameter('type', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, entity, type, ...fields };
						if (body.options && typeof body.options === 'string') {
							body.options = (body.options as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						if (body.pipeline_ids && typeof body.pipeline_ids === 'string') {
							body.pipeline_ids = (body.pipeline_ids as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						responseData = await alzeApiRequest.call(this, 'POST', '/custom-fields', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('customFieldId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const type = this.getNodeParameter('type', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						// `entity` is fixed at creation: the API does not accept it on update
						const body: IDataObject = { name, type, ...fields };
						if (body.options && typeof body.options === 'string') {
							body.options = (body.options as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						if (body.pipeline_ids && typeof body.pipeline_ids === 'string') {
							body.pipeline_ids = (body.pipeline_ids as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						responseData = await alzeApiRequest.call(this, 'PUT', `/custom-fields/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('customFieldId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						if (fields.typePatch) {
							body.type = fields.typePatch;
							delete body.typePatch;
						}
						if (body.options && typeof body.options === 'string') {
							body.options = (body.options as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						if (body.pipeline_ids && typeof body.pipeline_ids === 'string') {
							body.pipeline_ids = (body.pipeline_ids as string).split(',').map(s => s.trim()).filter(Boolean);
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/custom-fields/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/custom-fields', {}, qs, i);
					}
				}

				// ==========================================
				//                SOURCE
				// ==========================================
				else if (resource === 'source') {
					if (operation === 'get') {
						const id = this.getNodeParameter('sourceId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/fontes/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('sourceId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/fontes/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/fontes', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('sourceId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/fontes/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('sourceId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/fontes/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/fontes', {}, qs, i);
					}
				}

				// ==========================================
				//                CAMPAIGN
				// ==========================================
				else if (resource === 'campaign') {
					if (operation === 'get') {
						const id = this.getNodeParameter('campaignId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/campanhas/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('campaignId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/campanhas/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/campanhas', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('campaignId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/campanhas/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('campaignId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/campanhas/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/campanhas', {}, qs, i);
					}
				}

				// ==========================================
				//                CHANNEL
				// ==========================================
				else if (resource === 'channel') {
					if (operation === 'get') {
						const id = this.getNodeParameter('channelId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/canais/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('channelId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/canais/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/canais', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('channelId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/canais/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('channelId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/canais/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/canais', {}, qs, i);
					}
				}

				// ==========================================
				//                ITEM CATEGORY
				// ==========================================
				else if (resource === 'itemCategory') {
					if (operation === 'get') {
						const id = this.getNodeParameter('itemCategoryId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/item-categories/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('itemCategoryId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/item-categories/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/item-categories', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('itemCategoryId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/item-categories/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('itemCategoryId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/item-categories/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/item-categories', {}, qs, i);
					}
				}

				// ==========================================
				//                ACTIVITY TYPE
				// ==========================================
				else if (resource === 'activityType') {
					if (operation === 'get') {
						const id = this.getNodeParameter('activityTypeId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/activity-types/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('activityTypeId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/activity-types/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/activity-types', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('activityTypeId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/activity-types/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('activityTypeId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/activity-types/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/activity-types', {}, qs, i);
					}
				}

				// ==========================================
				//                TAG
				// ==========================================
				else if (resource === 'tag') {
					if (operation === 'get') {
						const id = this.getNodeParameter('tagId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/tags/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('tagId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/tags/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/tags', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('tagId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/tags/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('tagId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/tags/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/tags', {}, qs, i);
					}
				}

				// ==========================================
				//                PROCESS RULE
				// ==========================================
				else if (resource === 'processRule') {
					if (operation === 'list') {
						const qs: IDataObject = {
							period_start: this.getNodeParameter('periodStart', i) as string,
							status: this.getNodeParameter('ruleStatus', i) as string,
						};
						toDateOnly(qs, ['period_start']);
						const response = await alzeApiRequest.call(this, 'GET', '/process-rules', {}, qs);
						const { period, business_hours, non_working_days } = response.meta;
						responseData = (response.data as IDataObject[]).map((rule) => ({
							...rule,
							period,
							business_hours,
							non_working_days,
						}));
					}
				}

				// ==========================================
				//                PROCESS RESULT
				// ==========================================
				else if (resource === 'processResult') {
					if (operation === 'saveBatch') {
						const body: IDataObject = {
							rule_version_id: this.getNodeParameter('ruleVersionId', i) as string,
							period_start: this.getNodeParameter('periodStart', i) as string,
							results: parseJsonArray(this.getNode(), this.getNodeParameter('results', i), 'Results (JSON)'),
						};
						const evaluatedAt = this.getNodeParameter('evaluatedAt', i) as string;
						if (evaluatedAt) body.evaluated_at = evaluatedAt;
						if (this.getNodeParameter('allowEmpty', i) as boolean) body.allow_empty = true;
						toDateOnly(body, ['period_start']);
						responseData = await alzeApiRequest.call(this, 'POST', '/process-results/batch', body);
						responseData = responseData.data;
					} else if (operation === 'summary') {
						const qs: IDataObject = {
							from: this.getNodeParameter('from', i) as string,
							to: this.getNodeParameter('to', i) as string,
							group_by: this.getNodeParameter('groupBy', i) as string,
							by_owner: this.getNodeParameter('byOwner', i) as boolean,
						};
						const ruleId = this.getNodeParameter('ruleId', i) as string;
						if (ruleId) qs.rule_id = ruleId;
						toDateOnly(qs, ['from', 'to']);
						const { data } = await alzeApiRequest.call(this, 'GET', '/process-results/summary', {}, qs);
						// Official and calibration never add up: each row says which one it is.
						responseData = [
							...(data.official as IDataObject[]).map((row) => ({ mode: 'official', ...row })),
							...(data.calibration as IDataObject[]).map((row) => ({ mode: 'calibration', ...row })),
						];
					}
				}

				// ==========================================
				//                DISTRIBUTION RULE
				// ==========================================
				else if (resource === 'distributionRule') {
					if (operation === 'get') {
						const id = this.getNodeParameter('distributionRuleId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/distribution-rules/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('distributionRuleId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/distribution-rules/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const mode = this.getNodeParameter('mode', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, mode, ...fields };
						if (body.originOwnerMapJson) {
							try {
								body.origin_owner_map = JSON.parse(body.originOwnerMapJson as string);
							} catch {
								// ignore parsing error
							}
							delete body.originOwnerMapJson;
						}
						responseData = await alzeApiRequest.call(this, 'POST', '/distribution-rules', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('distributionRuleId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const mode = this.getNodeParameter('mode', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, mode, ...fields };
						if (body.originOwnerMapJson) {
							try {
								body.origin_owner_map = JSON.parse(body.originOwnerMapJson as string);
							} catch {
								// ignore parsing error
							}
							delete body.originOwnerMapJson;
						}
						responseData = await alzeApiRequest.call(this, 'PUT', `/distribution-rules/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'patch') {
						const id = this.getNodeParameter('distributionRuleId', i) as string;
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { ...fields };
						if (fields.namePatch) {
							body.name = fields.namePatch;
							delete body.namePatch;
						}
						if (fields.modePatch) {
							body.mode = fields.modePatch;
							delete body.modePatch;
						}
						if (body.originOwnerMapJson) {
							try {
								body.origin_owner_map = JSON.parse(body.originOwnerMapJson as string);
							} catch {
								// ignore parsing error
							}
							delete body.originOwnerMapJson;
						}
						responseData = await alzeApiRequest.call(this, 'PATCH', `/distribution-rules/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/distribution-rules', {}, qs, i);
					}
				}

				// ==========================================
				//                WEBHOOK
				// ==========================================
				else if (resource === 'webhook') {
					if (operation === 'get') {
						const id = this.getNodeParameter('webhookId', i) as string;
						responseData = await alzeApiRequest.call(this, 'GET', `/webhooks/${id}`);
						responseData = responseData.data;
					} else if (operation === 'delete') {
						const id = this.getNodeParameter('webhookId', i) as string;
						responseData = await alzeApiRequest.call(this, 'DELETE', `/webhooks/${id}`);
						responseData = deleteResult(responseData, id);
					} else if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const target_url = this.getNodeParameter('targetUrl', i) as string;
						const events = this.getNodeParameter('events', i) as string[];
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, target_url, events, ...fields };
						responseData = await alzeApiRequest.call(this, 'POST', '/webhooks', body);
						responseData = responseData.data;
					} else if (operation === 'update') {
						const id = this.getNodeParameter('webhookId', i) as string;
						const name = this.getNodeParameter('nameUpdate', i) as string;
						const target_url = this.getNodeParameter('targetUrl', i) as string;
						const events = this.getNodeParameter('events', i) as string[];
						const fields = this.getNodeParameter('fieldsToSet', i) as IDataObject;
						const body: IDataObject = { name, target_url, events, ...fields };
						responseData = await alzeApiRequest.call(this, 'PUT', `/webhooks/${id}`, body);
						responseData = responseData.data;
					} else if (operation === 'list') {
						const q = this.getNodeParameter('q', i) as string;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = { ...additionalFields };
						if (q) qs.q = q;
						applyOrderParams(this, i, qs);
						responseData = await alzeApiRequestAllItems.call(this, 'GET', '/webhooks', {}, qs, i);
					}
				}

				if (responseData === UNHANDLED) {
					throw new NodeOperationError(
						this.getNode(),
						`The operation "${operation}" of "${resource}" is no longer supported by the Alze API`,
						{ itemIndex: i },
					);
				}

				const executionData = this.helpers.returnJsonArray(responseData);
				returnData.push(...executionData);

			} catch (error) {
				if (this.continueOnFail()) {
					const executionData = this.helpers.returnJsonArray({ error: error.message });
					returnData.push(...executionData);
				} else {
					// eslint-disable-next-line @n8n/community-nodes/require-node-api-error
					throw error;
				}
			}
		}

		return [returnData];
	}
}
