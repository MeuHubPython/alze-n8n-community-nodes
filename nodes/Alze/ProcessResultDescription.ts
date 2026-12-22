import { INodeProperties } from 'n8n-workflow';

export const processResultOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['processResult'],
			},
		},
		options: [
			{
				name: 'Get Summary',
				value: 'summary',
				description: 'Read totals by rule and week or month',
				action: 'Get a process results summary',
			},
			{
				name: 'Save Batch',
				value: 'saveBatch',
				description: 'Save every case of a rule version in a week. Replaces the previous delivery.',
				action: 'Save a batch of process results',
			},
		],
		default: 'summary',
	},
];

export const processResultFields: INodeProperties[] = [
	{
		displayName: 'Rule Version ID',
		name: 'ruleVersionId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['saveBatch'],
			},
		},
		description: 'The rule_version_id returned by Process Rule: Get Many',
	},
	{
		displayName: 'Week Start',
		name: 'periodStart',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['saveBatch'],
			},
		},
		description: 'Monday of the week being delivered',
	},
	{
		displayName: 'Results (JSON)',
		name: 'results',
		type: 'json',
		required: true,
		default: '[]',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['saveBatch'],
			},
		},
		description: 'Array with every case of the week: deal_id, triggered_at, verdict and, optionally, evidence, evidence_author, evidence_at and response_at. Evidence is only text written by the team, never by the lead.',
	},
	{
		displayName: 'Evaluated At',
		name: 'evaluatedAt',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['saveBatch'],
			},
		},
		description: 'Optional. When the evaluation ran, with timezone. E.g. 2026-12-21T07:30:00-03:00.',
	},
	{
		displayName: 'Allow Empty',
		name: 'allowEmpty',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['saveBatch'],
			},
		},
		description: 'Whether an empty list may clear the week',
	},
	{
		displayName: 'From',
		name: 'from',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['summary'],
			},
		},
		description: 'First day of the period',
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['summary'],
			},
		},
		description: 'Last day of the period',
	},
	{
		displayName: 'Group By',
		name: 'groupBy',
		type: 'options',
		options: [
			{ name: 'Month', value: 'month' },
			{ name: 'Week', value: 'week' },
		],
		default: 'week',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['summary'],
			},
		},
		description: 'How to group the totals',
	},
	{
		displayName: 'By Owner',
		name: 'byOwner',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['summary'],
			},
		},
		description: 'Whether to split the totals by deal owner at the time of the trigger',
	},
	{
		displayName: 'Rule ID',
		name: 'ruleId',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['processResult'],
				operation: ['summary'],
			},
		},
		description: 'Optional. Only this rule.',
	},
];
