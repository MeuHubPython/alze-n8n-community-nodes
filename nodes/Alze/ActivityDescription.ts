import { INodeProperties } from 'n8n-workflow';

export const activityOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['activity'],
			},
		},
		options: [
			{
				name: 'Complete',
				value: 'complete',
				description: 'Mark an activity as completed',
				action: 'Complete an activity',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new activity',
				action: 'Create an activity',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete an activity',
				action: 'Delete an activity',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get details of an activity',
				action: 'Get an activity',
			},
			{
				name: 'Get Many',
				value: 'list',
				description: 'List activities',
				action: 'Get many activities',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update an activity. Only the fields sent are changed.',
				action: 'Update an activity',
			},
		],
		default: 'list',
	},
];

export const activityFields: INodeProperties[] = [
	// ----------------------------------
	//         activity: get / delete / update / complete
	// ----------------------------------
	{
		displayName: 'Activity ID',
		name: 'activityId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['get', 'delete', 'update', 'complete'],
			},
		},
		description: 'The ID of the activity',
	},

	// ----------------------------------
	//         activity: complete
	// ----------------------------------
	// (Empty payload for complete operation)

	// ----------------------------------
	//         activity: create
	// ----------------------------------
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['create'],
			},
		},
		description: 'Title of the activity',
	},
	{
		displayName: 'Deal ID',
		name: 'dealId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['create'],
			},
		},
		description: 'The ID of the associated deal',
	},
	{
		displayName: 'Due Date',
		name: 'dueDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['create'],
			},
		},
		description: 'Deadline or scheduled date for the activity',
	},

	// ----------------------------------
	//         activity: list
	// ----------------------------------
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
			},
		},
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: {
			minValue: 1,
		},
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
				returnAll: [false],
			},
		},
	},
	{
		displayName: 'Search Query',
		name: 'q',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
			},
		},
		description: 'Text search in titles',
	},
	{
		displayName: 'Order By',
		name: 'orderBy',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
			},
		},
		description: 'Field to sort by. E.g. created_at',
	},
	{
		displayName: 'Order Direction',
		name: 'orderDirection',
		type: 'options',
		options: [
			{ name: 'Ascending', value: 'asc' },
			{ name: 'Default', value: '' },
			{ name: 'Descending', value: 'desc' },
		],
		default: '',
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
			},
		},
		description: 'Sort direction. Default keeps the natural order of the resource.',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['list'],
			},
		},
		options: [
			{
				displayName: 'Activity Type ID',
				name: 'activity_type_id',
				type: 'string',
				default: '',
				description: 'Filter by activity type',
			},
			{
				displayName: 'Completed From',
				name: 'completed_from',
				type: 'dateTime',
				default: '',
				description: 'Completed on or after this day',
			},
			{
				displayName: 'Completed To',
				name: 'completed_to',
				type: 'dateTime',
				default: '',
				description: 'Completed on or before this day',
			},
			{
				displayName: 'Contact (Person) ID',
				name: 'person_id',
				type: 'string',
				default: '',
				description: 'Filter activities by person ID',
			},
			{
				displayName: 'Created From',
				name: 'created_from',
				type: 'dateTime',
				default: '',
				description: 'Created on or after this day',
			},
			{
				displayName: 'Created To',
				name: 'created_to',
				type: 'dateTime',
				default: '',
				description: 'Created on or before this day',
			},
			{
				displayName: 'Deal ID',
				name: 'deal_id',
				type: 'string',
				default: '',
				description: 'Filter by associated deal ID',
			},
			{
				displayName: 'Due From',
				name: 'due_from',
				type: 'dateTime',
				default: '',
				description: 'Due on or after this day',
			},
			{
				displayName: 'Due To',
				name: 'due_to',
				type: 'dateTime',
				default: '',
				description: 'Due on or before this day',
			},
			{
				displayName: 'External Sync Code',
				name: 'external_sync_code',
				type: 'string',
				default: '',
				description: 'Filter by external synchronization code',
			},
			{
				displayName: 'Organization ID',
				name: 'organization_id',
				type: 'string',
				default: '',
				description: 'Filter by associated organization ID',
			},
			{
				displayName: 'Pipeline ID',
				name: 'pipeline_id',
				type: 'string',
				default: '',
				description: 'Filter by the pipeline the deal is in today',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Closed', value: 'closed' },
					{ name: 'Done', value: 'done' },
					{ name: 'In Progress', value: 'in_progress' },
					{ name: 'To Do', value: 'todo' },
				],
				default: 'todo',
				description: 'Filter by activity status',
			},
		],
	},

	// ----------------------------------
	//         activity: create / update options
	// ----------------------------------
	{
		displayName: 'Fields to Set',
		name: 'fieldsToSet',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['activity'],
				operation: ['create', 'update'],
			},
		},
		options: [
			{
				displayName: 'Activity Type ID',
				name: 'activity_type_id',
				type: 'string',
				default: '',
				description: 'ID of the activity type (UUID)',
			},
			{
				displayName: 'Contact (Person) ID',
				name: 'person_id',
				type: 'string',
				default: '',
				description: 'ID of the associated person/contact',
			},
			{
				displayName: 'Deal ID',
				name: 'deal_id',
				type: 'string',
				default: '',
				description: 'ID of the associated deal',
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description: 'Details / observations of the activity',
			},
			{
				displayName: 'Due Date',
				name: 'due_date',
				type: 'dateTime',
				default: '',
				description: 'Planned due date',
			},
			{
				displayName: 'Due Time (HH:MM:SS)',
				name: 'due_time',
				type: 'string',
				default: '',
				description: 'Planned due time (e.g. 14:30:00)',
			},
			{
				displayName: 'External Sync Code',
				name: 'external_sync_code',
				type: 'string',
				default: '',
				description: 'External synchronization code for integration',
			},
			{
				displayName: 'Organization ID',
				name: 'organization_id',
				type: 'string',
				default: '',
				description: 'ID of the associated organization',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Closed', value: 'closed' },
					{ name: 'Done', value: 'done' },
					{ name: 'In Progress', value: 'in_progress' },
					{ name: 'To Do', value: 'todo' },
				],
				default: 'todo',
				description: 'Status of the activity',
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						'/operation': ['update'],
					},
				},
				description: 'Title of the activity',
			},
		],
	},
];
