import { INodeProperties } from 'n8n-workflow';

export const processRuleOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['processRule'],
			},
		},
		options: [
			{
				name: 'Get Many',
				value: 'list',
				description: 'List the process rules valid in a week',
				action: 'Get many process rules',
			},
		],
		default: 'list',
	},
];

export const processRuleFields: INodeProperties[] = [
	{
		displayName: 'Week Start',
		name: 'periodStart',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['processRule'],
				operation: ['list'],
			},
		},
		description: 'Monday of the week. Each rule comes with the business hours and the non-working days of the period.',
	},
	{
		displayName: 'Status',
		name: 'ruleStatus',
		type: 'options',
		options: [
			{ name: 'Active', value: 'active' },
			{ name: 'All (Inactive Ones as Calibration)', value: 'all' },
		],
		default: 'active',
		displayOptions: {
			show: {
				resource: ['processRule'],
				operation: ['list'],
			},
		},
		description: 'Which rules to return',
	},
];
